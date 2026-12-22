import type { AcademicYear } from '../../types/academicYear';
import type { FieldError } from '../../types/api';
import type { OutcomeChoice, OutcomePayload, Preparation, PreparationStudent, PreparationTeaching, TeachingPlan } from '../../types/calendar';
import type { ClassListItem } from '../../types/class';
import type { Student } from '../../types/student';
import { ApiError } from '../apiClient';
import { updateAccount } from './auth';
import { activeYear, previousYear, startedInSample, yearById } from './calendarStore';
import { allClasses } from './classes';
import { hasRegisterFor } from './attendance';
import { hasOwnResult, resultFor } from './results';
import { canSee, canSeeClass, divisionOfClass, needAdmin, outOfScope, scopeNow } from './scope';
import { enroll, rollIn, studentsFixture, unenroll, yearsOf } from './students';
import { isActiveTeacher, setTeaching, startYear, subjectsOfClass, teachingOf } from './teachers';
import { subjectFits } from './subjects';
import { clearTimetables } from './timetable';

// Dev-only stand-in for preparing a new year (contract §9.8, §10.21).
const delay = () => new Promise((r) => setTimeout(r, 200));
const outcomes = new Map<string, Map<string, OutcomePayload>>(); // by the new year, then by student
const plans = new Map<string, Map<string, TeachingPlan>>(); // by the new year, then by class
const of = <T>(m: Map<string, Map<string, T>>, id: string) => { if (!m.has(id)) m.set(id, new Map()); return m.get(id)!; };
export const hasPreparation = (yearId: string) => Boolean(outcomes.get(yearId)?.size || plans.get(yearId)?.size);

/** What was decided here, or in a year opened before, what the enrollments show. */
function decided(s: Student, year: AcademicYear, lastId: string): OutcomePayload | undefined {
  const own = outcomes.get(year.id)?.get(s.id);
  const years = yearsOf(s);
  const outcome = years.find((y) => y.academic_year_id === lastId)?.outcome;
  return own ?? (year.status !== 'PLANNED' && outcome ? { student_id: s.id, outcome, next_class_id: outcome === 'COMPLETED' ? null : years.find((y) => y.academic_year_id === year.id)?.class_id ?? null } : undefined);
}
/** The sample years were opened with their teachers in place. */
const confirmed = (yearId: string, classId: string) => plans.get(yearId)?.has(classId) || yearId.startsWith('ay-2');
const conflict = (message: string) => new ApiError('conflict', 409, 'CONFLICT', message);
function yearFor(id: string): { year: AcademicYear; last: AcademicYear | undefined } {
  needAdmin();
  const year = yearById(id);
  if (!year) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Academic year was not found.');
  return { year, last: previousYear(year) };
}
function classFor(id: string): ClassListItem {
  const c = allClasses.find((x) => x.id === id && canSeeClass(id));
  if (!c) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  return c;
}
const named = (c: { id: string; name: string }) => ({ id: c.id, name: c.name });
const yearNo = (level: string) => Number(level.slice(-1));

export async function preparation(yearId: string): Promise<Preparation> {
  await delay();
  const { year, last } = yearFor(yearId);
  return {
    academic_year: named(year), previous_year: last ? named(last) : null,
    classes: allClasses.filter((c) => canSeeClass(c.id)).flatMap((c) => {
      const roll = last ? rollIn(c.id, last.id) : [];
      if (c.status !== 'ACTIVE' && !roll.length) return [];
      return [{ class: { ...named(c), division: c.division }, students: roll.length, students_decided: roll.filter((s) => decided(s, year, last!.id)).length, teaching_confirmed: confirmed(yearId, c.id) }];
    }),
  };
}

function suggest(s: Student, from: ClassListItem): OutcomeChoice {
  if (s.status !== 'ACTIVE' && s.class_id === from.id) return { outcome: 'LEFT', next_class: null };
  if (yearNo(from.level) === 3) return { outcome: 'COMPLETED', next_class: null };
  const level = `${from.division} ${yearNo(from.level) + 1}`;
  const next = allClasses.find((c) => c.level === level && c.section === from.section && c.status === 'ACTIVE' && canSeeClass(c.id));
  return { outcome: 'PROMOTED', next_class: next ? named(next) : null };
}

function averageOf(s: Student, classId: string, year: AcademicYear): number | null {
  const subjects = [...new Set(subjectsOfClass(classId, year.id).map((x) => x.subject.id))];
  const totals = year.terms.filter((t) => t.division === divisionOfClass(classId) && t.status !== 'PLANNED')
    .flatMap((t) => subjects.flatMap((subject_id) => resultFor({ academic_year_id: year.id, term_id: t.id, class_id: classId, subject_id }, s).total ?? []));
  return totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : null;
}

export async function preparationStudents(yearId: string, classId: string): Promise<PreparationStudent[]> {
  await delay();
  const { year, last } = yearFor(yearId);
  const from = classFor(classId);
  if (!last) return [];
  return rollIn(classId, last.id).map((s) => {
    const saved = decided(s, year, last.id);
    const next = saved?.next_class_id && allClasses.find((c) => c.id === saved.next_class_id);
    return {
      student: { id: s.id, display_name: s.display_name, admission_number: s.admission_number },
      average: averageOf(s, classId, last), attendance_rate: last.terms.some((t) => startedInSample(t.id)) ? s.attendance_rate : null,
      suggested: suggest(s, from), saved: saved ? { outcome: saved.outcome, next_class: next ? named(next) : null } : null,
    };
  });
}

/** Moves one student into the open year, as decided. */
function apply(s: Student, p: OutcomePayload, year: AcademicYear, last: AcademicYear) {
  unenroll(s, year.id, last.id, p.outcome);
  const next = allClasses.find((c) => c.id === p.next_class_id);
  if (next) enroll(s, next, year);
  else { s.status = 'INACTIVE'; updateAccount(s.id, { status: 'INACTIVE' }); }
}

export async function saveOutcomes(yearId: string, list: OutcomePayload[]): Promise<void> {
  await delay();
  const { year, last } = yearFor(yearId);
  if (year.status === 'CLOSED' || !last) throw conflict('Outcomes can be saved only for a new year that is not closed.');
  const done = of(outcomes, yearId);
  const wrong: FieldError[] = [];
  const work = list.map((p, i) => {
    const s = studentsFixture.find((x) => x.id === p.student_id);
    const past = s && yearsOf(s).find((y) => y.academic_year_id === last.id);
    const from = past && allClasses.find((c) => c.id === past.class_id);
    if (!s || !from || !canSeeClass(from.id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Student was not found.');
    const to = p.next_class_id ? allClasses.find((c) => c.id === p.next_class_id && c.status === 'ACTIVE' && canSeeClass(c.id)) : undefined;
    const step = p.outcome === 'PROMOTED' ? 1 : 0;
    const fits = p.outcome === 'PROMOTED' || p.outcome === 'REPEATED' ? !!to && to.division === from.division && yearNo(to.level) === yearNo(from.level) + step
      : !p.next_class_id && (p.outcome === 'LEFT' || yearNo(from.level) === 3);
    if (!fits) wrong.push({ field: `students.${i}.next_class_id`, code: 'INVALID', message: `Choose where ${s.display_name} goes next.` });
    return { s, p };
  });
  if (wrong.length) throw new ApiError('validation', 422, 'VALIDATION_ERROR', wrong[0].message, wrong);
  const changed = work.filter(({ s, p }) => { const was = decided(s, year, last.id); return !was || was.outcome !== p.outcome || was.next_class_id !== p.next_class_id; });
  if (year.status === 'ACTIVE') {
    const stuck = changed.find(({ s }) => hasRegisterFor(s.id, year.id) || year.terms.some((t) => hasOwnResult(s.id, t.id)));
    if (stuck) throw conflict(`${stuck.s.display_name} already has a register or a result in ${year.name}, so their outcome can no longer change here.`);
    changed.forEach(({ s, p }) => apply(s, p, year, last));
  }
  changed.forEach(({ s, p }) => done.set(s.id, p));
}

export async function preparationTeaching(yearId: string, classId: string): Promise<PreparationTeaching> {
  await delay();
  const { last } = yearFor(yearId);
  classFor(classId);
  return { previous: last ? teachingOf(classId, last.id) : { class_teacher: null, subjects: [] }, saved: of(plans, yearId).get(classId) ?? null };
}

export async function saveTeaching(yearId: string, classId: string, p: TeachingPlan): Promise<void> {
  await delay();
  const { year } = yearFor(yearId);
  const c = classFor(classId);
  const done = of(plans, yearId);
  if (year.status === 'CLOSED') throw conflict('This year is closed.');
  if (year.status === 'ACTIVE' && confirmed(yearId, classId)) throw conflict('This class is already confirmed. Change its teachers on the class page.');
  const invalid = (field: string, message: string) => new ApiError('validation', 422, 'VALIDATION_ERROR', message, [{ field, code: 'INVALID', message }]);
  if (p.class_teacher_id && !isActiveTeacher(p.class_teacher_id)) throw invalid('class_teacher_id', 'Choose an active teacher.');
  p.subjects.forEach((s, i) => {
    if (s.teacher_id && !isActiveTeacher(s.teacher_id)) throw invalid(`subjects.${i}.teacher_id`, 'Choose an active teacher.');
    if (!subjectFits(s.subject_id, c.division) || p.subjects.findIndex((x) => x.subject_id === s.subject_id) !== i) throw invalid(`subjects.${i}.subject_id`, 'Choose each active subject of this division once.');
  });
  done.set(classId, p);
  if (year.status === 'ACTIVE') setTeaching(classId, p);
}

/** Everything prepared takes effect together when the year opens. Whoever was left out has no class yet. */
export function openPrepared(year: AcademicYear) {
  const last = previousYear(year);
  const classes = allClasses.filter((c) => canSeeClass(c.id));
  if (last) {
    const done = of(outcomes, year.id);
    const leaving = classes.flatMap((c) => rollIn(c.id, last.id));
    startYear(last.id, classes.map((c) => c.id));
    clearTimetables(classes.map((c) => c.id));
    leaving.forEach((s) => { const p = done.get(s.id); if (p) apply(s, p, year, last); else unenroll(s, year.id, last.id, null); });
  }
  of(plans, year.id).forEach((p, classId) => setTeaching(classId, p));
}

/** POST /enrollments (contract §10.4): a class for a student who has none in the active year. */
export async function enrollStudent(p: { student_id: string; class_id: string; start_date: string }): Promise<void> {
  await delay();
  needAdmin();
  const year = activeYear();
  if (!year) throw conflict('Open an academic year first.');
  const s = studentsFixture.find((x) => x.id === p.student_id);
  if (!s || s.class_id || !(canSee(s.division) || scopeNow().managesSchool)) {
    if (s?.class_id && canSeeClass(s.class_id)) throw conflict('This student already has a class this year.');
    throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Student was not found.');
  }
  const c = classFor(p.class_id);
  if (c.status !== 'ACTIVE') throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose an active class.', [{ field: 'class_id', code: 'INVALID', message: 'Choose an active class.' }]);
  if (c.division !== s.division && !scopeNow().managesSchool) throw outOfScope();
  if (p.start_date < year.start_date || p.start_date > year.end_date) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `Choose a date in ${year.name}.`, [{ field: 'start_date', code: 'OUT_OF_RANGE', message: `Choose a date in ${year.name}.` }]);
  enroll(s, c, year);
  s.status = 'ACTIVE';
  updateAccount(s.id, { status: 'ACTIVE' });
}
