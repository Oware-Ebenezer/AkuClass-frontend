import type { FieldError } from '../../types/api';
import type { AcademicYear, Term } from '../../types/academicYear';
import type { ClosingCheck, DatesPatch, TermPayload, TermTeaching, YearPayload } from '../../types/calendar';
import type { Division } from '../../types';
import { ApiError } from '../apiClient';
import { shown } from './academicYears';
import { hasRegister } from './attendance';
import { activeYear, schoolYears, termOf, yearById } from './calendarStore';
import { allClasses } from './classes';
import { notifyTeacher } from './outbox';
import { hasPreparation, openPrepared } from './preparation';
import { entryCount, hasResults, isReleased } from './results';
import { canSee, canSeeClass, inSchool, needAdmin, needWholeSchool } from './scope';
import { dropGrading, keepGrading } from './settings';
import { studentsFixture, yearsOf } from './students';
import { subjectsOfClass, teachingOf } from './teachers';

// Dev-only stand-in for changing the academic calendar (contract §9.5, §9.6, §10.17).
const delay = () => new Promise((r) => setTimeout(r, 200));
const conflict = (message: string, code = 'CONFLICT', details: FieldError[] = []) => new ApiError('conflict', 409, code, message, details);
const invalid = (field: string, message: string) => new ApiError('validation', 422, 'VALIDATION_ERROR', message, [{ field, code: 'INVALID', message }]);
const notFound = (what: string) => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', `${what} was not found.`);
const WHOLE = 'Only an admin who manages the whole school can change the academic year.';

function yearFor(id: string): AcademicYear {
  needAdmin();
  const y = yearById(id);
  if (!y) throw notFound('Academic year');
  return y;
}
function termFor(id: string): { term: Term; year: AcademicYear } {
  needAdmin();
  const term = termOf(id);
  if (!term || !canSee(term.division)) throw notFound('Term');
  return { term, year: schoolYears().find((y) => y.terms.includes(term))! };
}
const overlaps = (a: YearPayload, b: YearPayload) => a.start_date <= b.end_date && b.start_date <= a.end_date;
function checkDates(p: YearPayload) {
  if (!p.name.trim()) throw invalid('name', 'Enter a name.');
  if (!p.start_date) throw invalid('start_date', 'Enter the first day.');
  if (!p.end_date || p.end_date <= p.start_date) throw invalid('end_date', 'The last day must be after the first day.');
}
function checkYear(p: YearPayload, id?: string) {
  checkDates(p);
  const others = schoolYears().filter((y) => y.id !== id);
  if (others.some((y) => y.name.toLowerCase() === p.name.toLowerCase())) throw conflict('An academic year with this name already exists.', 'CONFLICT', [{ field: 'name', code: 'DUPLICATE', message: 'An academic year with this name already exists.' }]);
  const hit = others.find((y) => overlaps(p, y));
  if (hit) throw invalid('start_date', `These dates overlap ${hit.name}.`);
}
function checkTerm(p: YearPayload, year: AcademicYear, division: Division, id?: string) {
  checkDates(p);
  if (p.start_date < year.start_date) throw invalid('start_date', `${year.name} starts on ${year.start_date}.`);
  if (p.end_date > year.end_date) throw invalid('end_date', `${year.name} ends on ${year.end_date}.`);
  const hit = year.terms.find((t) => t.id !== id && t.division === division && overlaps(p, t));
  if (hit) throw invalid('start_date', `These dates overlap ${hit.name}.`);
}
const outside = (what: string) => conflict(`Some ${what} already recorded fall outside these dates. They are kept if you save.`, 'RECORDS_OUTSIDE_DATES');
/** Whether registers exist on the days that the new dates leave out. */
const registersCut = (from: YearPayload, to: YearPayload, divisions: Division[]) => divisions.some((d) =>
  (to.start_date > from.start_date && hasRegister(d, from.start_date, to.start_date)) || (to.end_date < from.end_date && hasRegister(d, to.end_date, from.end_date, true)));
const datesOf = ({ name, start_date, end_date }: YearPayload): YearPayload => ({ name, start_date, end_date });
const merged = (now: YearPayload, { name, start_date, end_date }: DatesPatch): YearPayload => ({ name: name?.trim() ?? now.name, start_date: start_date ?? now.start_date, end_date: end_date ?? now.end_date });

let seq = 0;
export async function addYear(p: YearPayload): Promise<AcademicYear> {
  await delay();
  needWholeSchool(WHOLE);
  checkYear(p);
  const y: AcademicYear = { ...datesOf(p), name: p.name.trim(), id: `ay-n${++seq}`, status: 'PLANNED', terms: [] };
  schoolYears().push(y);
  return shown(y);
}

export async function patchYear(id: string, p: DatesPatch): Promise<AcademicYear> {
  await delay();
  needWholeSchool(WHOLE);
  const y = yearFor(id);
  if (y.status === 'CLOSED') throw conflict('Open this year again before changing it.');
  const next = merged(y, p);
  checkYear(next, id);
  const loose = y.terms.find((t) => t.start_date < next.start_date || t.end_date > next.end_date);
  if (loose) throw invalid(loose.start_date < next.start_date ? 'start_date' : 'end_date', `${loose.division} ${loose.name} would fall outside the year.`);
  const enrolled = next.start_date > y.start_date && studentsFixture.some((s) => canSeeStudentYear(s, id));
  if (!p.confirm_records_outside && (enrolled || registersCut(y, next, ['JHS', 'SHS'].filter((d) => inSchool(d as Division)) as Division[]))) throw outside('registers or enrollments');
  Object.assign(y, next);
  return shown(y);
}
const canSeeStudentYear = (s: (typeof studentsFixture)[number], yearId: string) => s.class_id !== null && canSeeClass(s.class_id) && yearsOf(s).some((e) => e.academic_year_id === yearId);

const laterOpened = <T extends { status: string }>(list: T[], isLater: (x: T) => boolean) => list.some((x) => isLater(x) && x.status !== 'PLANNED');

export async function openYear(id: string): Promise<AcademicYear> {
  await delay();
  needWholeSchool(WHOLE);
  const y = yearFor(id);
  const active = activeYear();
  if (active) throw conflict(active === y ? 'This year is already open.' : `Close ${active.name} first. Only one academic year can be open.`);
  if (y.status === 'CLOSED' && laterOpened(schoolYears(), (x) => x.start_date > y.start_date)) throw conflict('A later year has been opened, so this one stays closed.');
  const first = y.status === 'PLANNED';
  y.status = 'ACTIVE';
  if (first) openPrepared(y);
  return shown(y);
}

export async function closeYear(id: string): Promise<AcademicYear> {
  await delay();
  needWholeSchool(WHOLE);
  const y = yearFor(id);
  if (y.status !== 'ACTIVE') throw conflict('This year is not open.');
  const open = y.terms.filter((t) => t.status === 'ACTIVE' && inSchool(t.division));
  if (open.length) throw conflict(`Close ${open.map((t) => `${t.division} ${t.name}`).join(' and ')} first.`);
  y.status = 'CLOSED';
  return shown(y);
}

export async function deleteYear(id: string): Promise<void> {
  await delay();
  needWholeSchool(WHOLE);
  const y = yearFor(id);
  if (y.status !== 'PLANNED' && (y.terms.some(used) || allClasses.some((c) => canSeeClass(c.id) && (c.class_teacher || subjectsOfClass(c.id).length)))) throw conflict('This year has records, so it cannot be deleted.');
  if (hasPreparation(id) || studentsFixture.some((s) => canSeeStudentYear(s, id))) throw conflict('This year has records, so it cannot be deleted.');
  schoolYears().splice(schoolYears().indexOf(y), 1);
}

export async function addTerm(yearId: string, p: TermPayload): Promise<Term> {
  await delay();
  const y = yearFor(yearId);
  if (!canSee(p.division)) throw notFound('Division');
  if (y.status === 'CLOSED') throw conflict('This year is closed.');
  checkTerm(p, y, p.division);
  if (y.terms.some((t) => t.division === p.division && t.sequence === p.sequence)) throw conflict('This term already exists. Load the page again.');
  const t: Term = { ...datesOf(p), name: p.name.trim(), id: `term-n${++seq}`, division: p.division, sequence: p.sequence, status: 'PLANNED' };
  y.terms.push(t);
  return { ...t };
}

export async function patchTerm(id: string, p: DatesPatch): Promise<Term> {
  await delay();
  const { term, year } = termFor(id);
  if (year.status === 'CLOSED') throw conflict('This year is closed. Open it again before changing its terms.');
  const next = merged(term, p);
  checkTerm(next, year, term.division, id);
  if (!p.confirm_records_outside && term.status !== 'PLANNED' && registersCut(term, next, [term.division])) throw outside('registers');
  Object.assign(term, next);
  return { ...term };
}

const used = (t: Term) => hasResults(t.id) || (t.status !== 'PLANNED' && hasRegister(t.division, t.start_date, t.end_date, true));
export async function deleteTerm(id: string): Promise<void> {
  await delay();
  const { term, year } = termFor(id);
  if (used(term)) throw conflict('This term has registers or results, so it cannot be deleted.');
  year.terms.splice(year.terms.indexOf(term), 1);
}

// What each teacher taught when the last term of a division closed, to say what is new or has ended.
const before = new Map<string, Map<string, string[]>>();
const classesOf = (d: Division) => allClasses.filter((c) => c.division === d && c.status === 'ACTIVE' && canSeeClass(c.id));
function dutiesIn(d: Division) {
  const duties = new Map<string, string[]>();
  const add = (id: string | undefined, text: string) => { if (id) duties.set(id, [...(duties.get(id) ?? []), text]); };
  for (const c of classesOf(d)) {
    add(c.class_teacher?.id, `class teacher of ${c.name}`);
    subjectsOfClass(c.id).forEach((s) => add(s.teacher?.id, `${s.subject.name} in ${c.name}`));
  }
  return duties;
}
function tellTeachers(term: Term) {
  const now = dutiesIn(term.division);
  const last = before.get(term.division);
  for (const id of new Set([...now.keys(), ...(last?.keys() ?? [])])) {
    const mine = now.get(id) ?? [];
    const had = last?.get(id) ?? mine;
    const added = mine.filter((x) => !had.includes(x));
    const ended = had.filter((x) => !mine.includes(x));
    notifyTeacher(id, {
      type: 'TEACHING_ASSIGNED', title: mine.length ? `${term.name}: your classes` : `${term.name}: you have no classes`, reference_type: 'TEACHING', reference_id: term.id,
      message: [mine.length ? `You are: ${mine.join('; ')}.` : 'Ask your school admin if you expected some.', !added.length && !ended.length ? 'Nothing has changed since last term.' : '',
        added.length ? `New: ${added.join('; ')}.` : '', ended.length ? `Ended: ${ended.join('; ')}.` : ''].filter(Boolean).join(' '),
    });
  }
}

export async function openTerm(id: string): Promise<Term> {
  await delay();
  const { term, year } = termFor(id);
  if (year.status !== 'ACTIVE') throw conflict(`Open ${year.name} first.`);
  const active = year.terms.find((t) => t.division === term.division && t.status === 'ACTIVE');
  if (active) throw conflict(active === term ? 'This term is already open.' : `Close ${active.name} first. Only one ${term.division} term can be open.`);
  if (term.status === 'CLOSED' && laterOpened(year.terms, (t) => t.division === term.division && t.sequence > term.sequence)) throw conflict('A later term has been opened, so this one stays closed. You can still correct its results.');
  const first = term.status === 'PLANNED';
  term.status = 'ACTIVE';
  dropGrading(id);
  if (first) tellTeachers(term);
  return { ...term };
}

export async function closeTerm(id: string): Promise<Term> {
  await delay();
  const { term } = termFor(id);
  if (term.status !== 'ACTIVE') throw conflict('This term is not open.');
  term.status = 'CLOSED';
  keepGrading(id);
  before.set(term.division, dutiesIn(term.division));
  return { ...term };
}

export async function closingCheck(id: string): Promise<ClosingCheck> {
  await delay();
  const { term, year } = termFor(id);
  const named = ({ id: i, name }: { id: string; name: string }) => ({ id: i, name });
  const classes = classesOf(term.division).filter((c) => studentsFixture.some((s) => s.class_id === c.id && s.status === 'ACTIVE'));
  return {
    missing_results: classes.flatMap((c) => [...new Map(subjectsOfClass(c.id).map((s) => [s.subject.id, s.subject])).values()].flatMap((subject) => {
      const n = entryCount({ academic_year_id: year.id, term_id: id, class_id: c.id, subject_id: subject.id });
      return n.entered < n.students ? [{ class: named(c), subject: named(subject), ...n }] : [];
    })),
    not_released: classes.filter((c) => !isReleased({ class_id: c.id, term_id: id })).map(named),
  };
}

/** Who teaches what now, to check when a term opens (contract §10.21). */
export async function termTeaching(id: string): Promise<TermTeaching> {
  await delay();
  const { term } = termFor(id);
  return classesOf(term.division).map((c) => ({ class: { id: c.id, name: c.name }, ...teachingOf(c.id) }));
}
