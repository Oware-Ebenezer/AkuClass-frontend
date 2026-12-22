import type { ClassTimetable, TimetableEntry, TimetableEntryPayload } from '../../types/timetable';
import type { MyLesson } from '../../types/teaching';
import { ApiError } from '../apiClient';
import { allClasses } from './classes';
import { periodsNow } from './periods';
import { canSee, canSeeClass, divisionOfClass, inSchool, needAdmin, teacherNow } from './scope';
import { classSubjects, subjectsOfClass } from './teachers';

// Dev-only data: a generated week for every class. Clashes (a teacher in two classes at the same
// time) are detected here, as the backend would. Edits live in memory.
const lessonIds = () => periodsNow().filter((p) => p.kind === 'LESSON').map((p) => p.id);
const delay = () => new Promise((r) => setTimeout(r, 200));

type Slot = Omit<TimetableEntry, 'conflict'>;
let store: Map<string, Slot[]> | null = null;

function init() {
  if (store) return store;
  const classes = allClasses;
  const pairs = classes.map((c) => subjectsOfClass(c.id));
  store = new Map();
  classes.forEach((c, ci) => {
    const list = pairs[ci];
    const slots: Slot[] = [];
    if (list.length) {
      for (let day = 1; day <= 5; day++) {
        lessonIds().forEach((pid, i) => {
          const p = list[((day - 1) * 3 + i * 2 + ci) % list.length];
          slots.push({ id: `tt-${c.id}-${day}-${pid}`, class_id: c.id, day_of_week: day, period_id: pid, subject: p.subject, teacher: p.teacher ? { id: p.teacher.id, display_name: p.teacher.display_name } : null, room: null });
        });
      }
    }
    store!.set(c.id, slots);
  });
  return store;
}

/** A new year starts without a timetable. */
export const clearTimetables = (classIds: string[]) => classIds.forEach((id) => init().set(id, []));

const visibleClass = (id: string) => allClasses.find((c) => c.id === id && canSeeClass(id));

function withConflict(s: Slot, all: Map<string, Slot[]>): TimetableEntry {
  let conflict: string | null = null;
  if (s.teacher) {
    for (const [cid, slots] of all) {
      if (cid === s.class_id || !inSchool(divisionOfClass(cid))) continue;
      const other = slots.find((o) => o.day_of_week === s.day_of_week && o.period_id === s.period_id && o.teacher?.id === s.teacher?.id);
      if (other) { conflict = `${s.teacher.display_name} is also scheduled for ${other.subject.name} in ${allClasses.find((c) => c.id === other.class_id)?.name ?? 'another class'} at this time.`; break; }
    }
  }
  return { ...s, conflict };
}

// Saving a teacher or room into two places at once is refused (contract §10.9). The generated week still holds a few
// clashes, so the screen's warning can be tried.
function refuseClash(s: Slot, all: Map<string, Slot[]>) {
  const { conflict } = withConflict(s, all);
  if (conflict) throw new ApiError('conflict', 409, 'CONFLICT', conflict);
  const room = s.room?.toLowerCase();
  for (const [cid, slots] of all) {
    if (!room || cid === s.class_id || !inSchool(divisionOfClass(cid))) continue;
    if (slots.some((o) => o.day_of_week === s.day_of_week && o.period_id === s.period_id && o.room?.toLowerCase() === room))
      throw new ApiError('conflict', 409, 'CONFLICT', `${s.room} is already in use at this time.`);
  }
}

export async function getTimetable(classId: string): Promise<ClassTimetable> {
  await delay();
  const all = init();
  const cls = visibleClass(classId);
  if (!cls) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  return {
    class: { id: cls.id, name: cls.name, division: cls.division, student_count: cls.student_count },
    periods: periodsNow(), entries: (all.get(classId) ?? []).map((s) => withConflict(s, all)),
  };
}

/** The signed-in teacher's lessons in every class. The names come from the class now, as a rename or a new teacher shows at once. */
export function lessonsNow(): MyLesson[] {
  const all = init();
  const me = teacherNow();
  return [...all.values()].flat().filter((s) => me && s.teacher?.id === me.id && canSeeClass(s.class_id))
    .map((s) => ({ ...withConflict(s, all), class: { id: s.class_id, name: allClasses.find((c) => c.id === s.class_id)!.name } }));
}

async function resolve(p: TimetableEntryPayload) {
  needAdmin();
  const pair = (await classSubjects(p.class_id)).find((x) => x.subject.id === p.subject_id && x.teacher?.id === p.teacher_id);
  if (!pair) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose one of this class’s subjects.');
  if (!(p.day_of_week >= 1 && p.day_of_week <= 5) || !lessonIds().includes(p.period_id)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose a school day and a lesson period.');
  return pair;
}

export async function addEntry(p: TimetableEntryPayload): Promise<TimetableEntry> {
  await delay();
  const all = init();
  const pair = await resolve(p);
  const slots = all.get(p.class_id) ?? [];
  if (slots.some((s) => s.day_of_week === p.day_of_week && s.period_id === p.period_id)) throw new ApiError('conflict', 409, 'CONFLICT', 'This period already has a lesson. Edit or remove it first.');
  const slot: Slot = { id: `tt-${p.class_id}-${p.day_of_week}-${p.period_id}-${slots.length}`, class_id: p.class_id, day_of_week: p.day_of_week, period_id: p.period_id, subject: pair.subject, teacher: pair.teacher ? { id: pair.teacher.id, display_name: pair.teacher.display_name } : null, room: p.room };
  refuseClash(slot, all);
  all.set(p.class_id, [...slots, slot]);
  return withConflict(slot, all);
}

export async function updateEntry(id: string, p: TimetableEntryPayload): Promise<TimetableEntry> {
  await delay();
  const all = init();
  const pair = await resolve(p);
  const slots = all.get(p.class_id) ?? [];
  const current = slots.find((s) => s.id === id);
  if (!current) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Timetable entry was not found.');
  if (slots.some((s) => s.id !== id && s.day_of_week === p.day_of_week && s.period_id === p.period_id)) throw new ApiError('conflict', 409, 'CONFLICT', 'That period already has a lesson.');
  const updated: Slot = { ...current, day_of_week: p.day_of_week, period_id: p.period_id, subject: pair.subject, teacher: pair.teacher ? { id: pair.teacher.id, display_name: pair.teacher.display_name } : null, room: p.room };
  refuseClash(updated, all);
  all.set(p.class_id, slots.map((s) => (s.id === id ? updated : s)));
  return withConflict(updated, all);
}

export async function removeEntry(id: string): Promise<void> {
  await delay();
  needAdmin();
  const all = init();
  for (const [cid, slots] of all) if (canSee(divisionOfClass(cid)) && slots.some((s) => s.id === id)) { all.set(cid, slots.filter((s) => s.id !== id)); return; }
  throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Timetable entry was not found.');
}

// Used by the periods fixture: the backend refuses to delete a period that entries still use.
export async function periodInUse(periodId: string): Promise<boolean> {
  for (const slots of (init()).values()) if (slots.some((s) => s.period_id === periodId)) return true;
  return false;
}
