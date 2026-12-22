import type { AttendanceRecord, AttendanceSession, RollCallPayload, UpdateRecordPayload } from '../../types/attendance';
import type { AttendanceStatus, Division } from '../../types';
import { shiftDate, todayIso } from '../../utils/format';
import { ApiError } from '../apiClient';
import { signedIn } from './auth';
import { activeTerm, activeYear, yearById } from './calendarStore';
import { allClasses } from './classes';
import { canSeeClass, divisionOfClass, hasWholeClass, outOfScope, teacherNow } from './scope';
import { studentsFixture } from './students';

// Dev-only: deterministic roll calls for past weekdays, and for every second class today, so there is one left to take.
// Roll calls taken here and edits live in memory.
interface Taken { term_id: string; at: string; by: AttendanceSession['recorded_by']; records: Map<string, UpdateRecordPayload>; }
const taken = new Map<string, Taken>();
const overrides = new Map<string, UpdateRecordPayload>();
const delay = () => new Promise((r) => setTimeout(r, 200));
const pad = (n: number) => String(n).padStart(2, '0');

function isRecorded(class_id: string, date: string) {
  if (class_id.includes('-new-') || !activeYear()?.id.startsWith('ay-2026')) return false; // only the sample classes have made-up registers
  const day = new Date(`${date}T00:00:00`).getDay();
  if (day === 0 || day === 6 || date > todayIso()) return false;
  return date < todayIso() || allClasses.findIndex((c) => c.id === class_id) % 2 === 1;
}
const onRoll = (class_id: string) => studentsFixture.filter((s) => s.class_id === class_id && s.status === 'ACTIVE').sort((a, b) => a.display_name.localeCompare(b.display_name));
/** The register belongs to the class teacher; an admin can take it too (contract §7.6). */
function visibleClass(id: string) {
  const cls = allClasses.find((c) => c.id === id && canSeeClass(id));
  if (cls && !hasWholeClass(id)) throw outOfScope('Only the class teacher or an admin can open this register.');
  return cls;
}
const outOfRange = (message: string) => new ApiError('validation', 422, 'VALIDATION_ERROR', message, [{ field: 'date', code: 'OUT_OF_RANGE', message }]);
/** A register is taken in the active term, from its first day (contract §10.7). */
function needThisTerm(classId: string, date: string) {
  const term = activeTerm(divisionOfClass(classId));
  if (!term) throw new ApiError('conflict', 409, 'CONFLICT', 'No term is open, so registers cannot be taken.');
  if (date >= term.start_date) return term;
  throw outOfRange('A register can be taken only in the current term.');
}
/** A teacher corrects registers of this year's terms, closed ones included; an admin those of any year (contract §10.7). */
function needThisYear(classId: string, date: string) {
  if (!activeYear()?.terms.some((t) => t.division === divisionOfClass(classId) && t.status !== 'PLANNED' && date >= t.start_date)) throw outOfRange('You can correct only registers of this academic year.');
}
/** Whether the division has a register between two days. `after` leaves out the first day instead of the last. */
export function hasRegister(d: Division, from: string, to: string, after = false): boolean {
  const classes = allClasses.filter((c) => c.division === d && canSeeClass(c.id));
  for (let date = after ? shiftDate(from, 1) : from; (after ? date <= to : date < to) && date <= todayIso(); date = shiftDate(date, 1)) {
    if (classes.some((c) => taken.has(`${c.id}:${date}`) || isRecorded(c.id, date))) return true;
  }
  return false;
}
export const hasRegisterFor = (studentId: string, yearId: string) => [...taken.values()].some((t) => yearById(yearId)?.terms.some((x) => x.id === t.term_id) && t.records.has(studentId));

export async function findSession({ class_id, date }: { class_id: string; date: string }): Promise<AttendanceSession | null> {
  await delay();
  const cls = visibleClass(class_id);
  const own = taken.get(`${class_id}:${date}`);
  if (!cls || !(own || isRecorded(class_id, date))) return null;
  const dayKey = Number(date.replaceAll('-', '')) % 97;

  const records: AttendanceRecord[] = (own ? onRoll(class_id).filter((s) => own.records.has(s.id)) : onRoll(class_id)).map((s, i) => {
    const seed = ((Number(s.admission_number.slice(-5)) || 0) * 7 + dayKey * 3 + i) % 40;
    const status: AttendanceStatus = seed < 2 ? 'ABSENT' : seed === 2 ? 'LATE' : seed === 3 ? 'EXCUSED' : 'PRESENT';
    const id = `${class_id}:${date}:${s.id}`;
    return {
      id, student_id: s.id, admission_number: s.admission_number, display_name: s.display_name, photo_url: s.photo_url, gender: s.gender, status,
      arrival_time: status === 'PRESENT' ? `07:${pad(30 + (seed % 25))}` : status === 'LATE' ? `08:${pad(10 + (seed % 20))}` : null,
      note: status === 'LATE' ? 'Arrived after roll call began' : null,
      ...own?.records.get(s.id), ...overrides.get(id),
    };
  });

  const count = (st: AttendanceStatus) => records.filter((r) => r.status === st).length;
  return {
    id: `${class_id}:${date}`, class_id, class_name: cls.name, date, label: 'Morning Roll Call',
    recorded_by: own ? own.by : cls.class_teacher, submitted_at: own?.at ?? `${date}T08:22:00`,
    summary: { enrolled: records.length, present: count('PRESENT'), absent: count('ABSENT'), late: count('LATE'), excused: count('EXCUSED') },
    records,
  };
}

const notFound = (what: string) => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', `${what} was not found.`);

export async function sessionById(id: string): Promise<AttendanceSession> {
  const [class_id, date] = id.split(':');
  const session = await findSession({ class_id, date });
  if (!session) throw notFound('Attendance register');
  return session;
}

// Stand-in for POST /attendance/sessions with its records (contract §10.7): everything is saved, or nothing.
export async function takeRollCall(p: RollCallPayload): Promise<void> {
  await delay();
  const cls = visibleClass(p.class_id);
  if (!cls) throw notFound('Class');
  const invalid = (field: string, message: string) => new ApiError('validation', 422, 'VALIDATION_ERROR', message, [{ field, code: 'INVALID', message }]);
  if (cls.status !== 'ACTIVE') throw invalid('class_id', 'This class is not active.');
  if (p.date > todayIso()) throw invalid('date', 'Attendance cannot be recorded for a future date.');
  const term = needThisTerm(p.class_id, p.date);
  const key = `${p.class_id}:${p.date}`;
  if (taken.has(key) || isRecorded(p.class_id, p.date)) throw new ApiError('conflict', 409, 'CONFLICT', 'The roll call for this class and date has already been recorded.');
  const roll = onRoll(p.class_id).map((s) => s.id);
  const sent = new Set(p.records.map((r) => r.student_id));
  if (!roll.length || sent.size !== p.records.length || sent.size !== roll.length || !roll.every((id) => sent.has(id)))
    throw invalid('records', 'Mark every student on the class roll once. The roll may have changed, so open it again.');
  const me = signedIn();
  taken.set(key, {
    term_id: term.id, at: new Date().toISOString(), by: me ? { id: me.id, display_name: me.display_name } : null,
    records: new Map(p.records.map(({ student_id, ...r }) => [student_id, r])),
  });
}

export async function patchRecord(id: string, payload: UpdateRecordPayload): Promise<AttendanceRecord> {
  const [class_id, date] = id.split(':');
  if (!visibleClass(class_id)) throw notFound('Attendance record');
  if (teacherNow()) needThisYear(class_id, date);
  overrides.set(id, payload);
  const record = (await findSession({ class_id, date }))?.records.find((r) => r.id === id);
  if (!record) throw notFound('Attendance record');
  return record;
}
