import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OutcomePayload } from '../../types/calendar';
import { academicRecord } from './academicRecord';
import { academicYears } from './academicYears';
import { findSession, patchRecord, takeRollCall } from './attendance';
import { me } from './auth';
import { addTerm, addYear, closeTerm, closeYear, closingCheck, deleteTerm, deleteYear, openTerm, openYear, patchTerm, patchYear, termTeaching } from './calendar';
import { classDetail, queryClasses, queryRoster } from './classes';
import { queryNotifications } from './notifications';
import { enrollStudent, preparation, preparationStudents, preparationTeaching, saveOutcomes, saveTeaching } from './preparation';
import { queryResults, saveResult } from './results';
import { queryStudents, setStudentStatus, studentDetail } from './students';
import { classSubjects, setSubjectTeacher } from './teachers';
import { getTimetable } from './timetable';

// One school year ending and the next beginning (contract §9.5, §9.6, §10.17, §10.21). The tests run in order.
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const all = { page: 1, page_size: 100 };
const CONFLICT = { status: 409 };
const OUT_OF_SCOPE = { status: 403, code: 'OUT_OF_SCOPE' };
const NOW = 'ay-2026-2027';
const JHS1 = `${NOW}-jhs-1`;
let next = '';
let nextTerm = '';
let finalClass = '';
const next27 = { name: '2027/2028', start_date: '2027-09-01', end_date: '2028-07-31' };
beforeAll(() => { vi.stubGlobal('setTimeout', (run: () => void) => { queueMicrotask(run); return 0; }); vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T09:00:00Z') }); });
afterEach(() => localStorage.clear());
afterAll(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('changing the calendar', () => {
  it('leaves the year to whole-school admins and each term to its division', async () => {
    as('usr-3');
    for (const run of [() => addYear(next27), () => closeTerm(JHS1), () => closingCheck(JHS1), () => preparation(NOW)]) await expect(run()).rejects.toMatchObject({ status: 403 });
    as('usr-5');
    for (const run of [() => addYear(next27), () => patchYear(NOW, { name: 'X' }), () => closeYear(NOW), () => openYear(NOW), () => deleteYear(NOW)]) await expect(run()).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(closeTerm(`${NOW}-shs-1`)).rejects.toMatchObject({ status: 404 });
  });
  it('checks names, dates and overlaps', async () => {
    as('usr-1');
    await expect(addYear({ ...next27, name: '2026/2027' })).rejects.toMatchObject({ status: 409, details: [{ field: 'name' }] });
    await expect(addYear({ ...next27, start_date: '2027-07-01' })).rejects.toMatchObject({ status: 422, details: [{ field: 'start_date' }] });
    await expect(addYear({ ...next27, end_date: '2027-08-01' })).rejects.toMatchObject({ status: 422, details: [{ field: 'end_date' }] });
    await expect(patchTerm(`${NOW}-jhs-2`, { start_date: '2026-12-10' })).rejects.toMatchObject({ status: 422 });
    await expect(patchTerm(`${NOW}-jhs-3`, { end_date: '2027-08-10' })).rejects.toMatchObject({ status: 422, details: [{ field: 'end_date' }] });
  });
  it('warns before dates leave out registers', async () => {
    as('usr-1');
    await expect(patchTerm(JHS1, { end_date: '2026-10-01' })).rejects.toMatchObject({ status: 409, code: 'RECORDS_OUTSIDE_DATES' });
    expect((await patchTerm(JHS1, { end_date: '2026-10-01', confirm_records_outside: true })).end_date).toBe('2026-10-01');
    await patchTerm(JHS1, { end_date: '2026-12-22' });
  });
  it('allows one open year, and one open term in each division', async () => {
    as('usr-1');
    await expect(openTerm(`${NOW}-jhs-2`)).rejects.toMatchObject(CONFLICT);
    await expect(openYear('ay-2025-2026')).rejects.toMatchObject(CONFLICT);
    await expect(closeYear(NOW)).rejects.toMatchObject(CONFLICT);
    await expect(deleteTerm(JHS1)).rejects.toMatchObject(CONFLICT);
    await expect(deleteYear(NOW)).rejects.toMatchObject(CONFLICT);
  });
});

describe('the next term', () => {
  it('starts empty after the last one closes, and tells teachers what changed', async () => {
    as('usr-1');
    const check = await closingCheck(JHS1);
    expect(check.not_released.length).toBeGreaterThan(0);
    await closeTerm(JHS1);
    as('usr-3');
    await expect(takeRollCall({ class_id: 'jhs-1a', date: '2026-12-22', records: [] } as never)).rejects.toMatchObject(CONFLICT);
    // A register of the closed term is still corrected by the class teacher.
    const fixed = { status: 'LATE' as const, arrival_time: '08:20', note: null };
    const day = (await findSession({ class_id: 'jhs-1a', date: '2026-10-05' }))!;
    expect(await patchRecord(day.records[0].id, fixed)).toMatchObject(fixed);
    await expect(patchRecord('jhs-1d:2026-10-05:stu-00001', fixed)).rejects.toMatchObject(OUT_OF_SCOPE); // only teaches a subject there
    await expect(patchRecord(day.records[0].id.replace('2026-10-05', '2026-06-01'), fixed)).rejects.toMatchObject({ status: 422 }); // last year
    as('usr-1');
    const link = (await classSubjects('jhs-1d')).find((s) => s.teacher?.id === 't-1')!;
    await setSubjectTeacher(link.id, null);
    expect((await termTeaching(`${NOW}-jhs-2`)).find((c) => c.class.id === 'jhs-1d')?.subjects.find((s) => s.subject.id === link.subject.id)?.teacher).toBeNull();
    await openTerm(`${NOW}-jhs-2`);
    expect((await me()).academic_context?.terms.map((t) => t.name)).toEqual(['Term 2', 'Semester 1']);
    const results = await queryResults({ ...all, academic_year_id: NOW, term_id: `${NOW}-jhs-2`, class_id: 'jhs-1a', subject_id: 'mathematics' });
    expect(results.data.every((r) => r.result_id === null)).toBe(true);
    await expect(openTerm(JHS1)).rejects.toMatchObject(CONFLICT); // a later one has been opened
    as('usr-3');
    const [first] = (await queryNotifications({ page: 1, page_size: 5 })).data;
    expect(first).toMatchObject({ type: 'TEACHING_ASSIGNED', reference_type: 'TEACHING', read_at: null });
    expect(first.message).toMatch(/class teacher of JHS 1A.*Ended: .* in JHS 1D/);
    as('usr-1');
    await setSubjectTeacher(link.id, 't-1');
    as('usr-3');
    expect((await queryNotifications({ page: 1, page_size: 5 })).data[0].title).toMatch(/^New for you: .* in JHS 1D/);
  });
});

describe('a new year', () => {
  let promoted = '', repeated = '', left = '', undecided = '';
  it('is prepared class by class, with suggestions and nothing changed yet', async () => {
    as('usr-1');
    next = (await addYear(next27)).id;
    const p = await preparation(next);
    expect(p.previous_year?.id).toBe(NOW);
    expect(p.classes.find((c) => c.class.id === 'jhs-1a')).toMatchObject({ students_decided: 0, teaching_confirmed: false });
    const rows = await preparationStudents(next, 'jhs-1a');
    expect(rows[0]).toMatchObject({ suggested: { outcome: 'PROMOTED', next_class: { id: 'jhs-2a' } }, saved: null });
    expect(rows[0].average).toBeGreaterThan(0);
    finalClass = p.classes.find((c) => c.class.name.startsWith('JHS 3') && c.students > 0)!.class.id;
    expect((await preparationStudents(next, finalClass)).find((r) => r.suggested.outcome !== 'LEFT')?.suggested).toEqual({ outcome: 'COMPLETED', next_class: null });
    [promoted, repeated, left, undecided] = rows.map((r) => r.student.id);
  });
  it('refuses a place that does not fit, and then saves nothing', async () => {
    as('usr-1');
    const bad = (outcome: OutcomePayload['outcome'], next_class_id: string | null) => saveOutcomes(next, [{ student_id: promoted, outcome: 'PROMOTED', next_class_id: 'jhs-2a' }, { student_id: repeated, outcome, next_class_id }]);
    for (const [o, c] of [['PROMOTED', 'jhs-1a'], ['PROMOTED', null], ['REPEATED', 'jhs-2a'], ['COMPLETED', null], ['LEFT', 'jhs-2a'], ['PROMOTED', 'shs-2a']] as const) await expect(bad(o, c)).rejects.toMatchObject({ status: 422, details: [{ field: 'students.1.next_class_id' }] });
    expect((await preparationStudents(next, 'jhs-1a')).every((r) => r.saved === null)).toBe(true);
    as('usr-6');
    await expect(preparationStudents(next, 'jhs-1a')).rejects.toMatchObject({ status: 404 });
  });
  it('keeps what is confirmed until the year opens', async () => {
    as('usr-1');
    await saveOutcomes(next, [{ student_id: promoted, outcome: 'PROMOTED', next_class_id: 'jhs-2a' }, { student_id: repeated, outcome: 'REPEATED', next_class_id: 'jhs-1a' }, { student_id: left, outcome: 'LEFT', next_class_id: null }]);
    const teaching = await preparationTeaching(next, 'jhs-2a');
    expect(teaching).toMatchObject({ saved: null });
    expect(teaching.previous.subjects.length).toBeGreaterThan(0);
    await expect(saveTeaching(next, 'jhs-2a', { class_teacher_id: 'nobody', subjects: [] })).rejects.toMatchObject({ status: 422 });
    await saveTeaching(next, 'jhs-2a', { class_teacher_id: 't-1', subjects: [{ subject_id: 'mathematics', teacher_id: 't-1' }] });
    expect((await studentDetail(promoted)).class_id).toBe('jhs-1a');
    await expect(deleteYear(next)).rejects.toMatchObject(CONFLICT); // it holds a preparation
    await expect(openYear(next)).rejects.toMatchObject(CONFLICT); // the last one is still open
  });
  it('moves everybody when it opens', async () => {
    as('usr-1');
    await closeTerm(`${NOW}-jhs-2`);
    await closeTerm(`${NOW}-shs-1`);
    await closeYear(NOW);
    expect((await me()).academic_context).toEqual({ academic_year: null, terms: [] });
    as('usr-3');
    expect((await queryClasses(all)).data).toEqual([]); // no classes between two years
    as('usr-1');
    await openYear(next);
    expect((await me()).academic_context?.academic_year?.id).toBe(next);
    expect((await academicYears())[0]).toMatchObject({ id: next, status: 'ACTIVE' });

    const up = await studentDetail(promoted);
    expect(up).toMatchObject({ class_id: 'jhs-2a', academic_year: '2027/2028' });
    expect(up.enrollment_history.slice(0, 2)).toMatchObject([{ academic_year_id: next, is_current: true, outcome: null }, { academic_year_id: NOW, outcome: 'PROMOTED' }]);
    expect((await studentDetail(repeated)).class_id).toBe('jhs-1a');
    expect(await studentDetail(left)).toMatchObject({ class_id: null, status: 'INACTIVE' });
    expect(await studentDetail(undecided)).toMatchObject({ class_id: null, status: 'ACTIVE' });
    expect((await queryRoster('jhs-1a', all)).data.map((s) => [s.id, s.last_year?.outcome])).toEqual([[repeated, 'REPEATED']]);
  });
  it('starts with the confirmed teachers only, and keeps last year for reference', async () => {
    as('usr-1');
    expect((await classDetail('jhs-2a')).class_teacher?.id).toBe('t-1');
    expect((await classSubjects('jhs-2a')).map((s) => s.subject.id)).toEqual(['mathematics']);
    expect(await classSubjects('jhs-1a')).toEqual([]);
    expect((await classDetail('jhs-1a')).class_teacher).toBeNull();
    expect((await getTimetable('jhs-2a')).entries).toEqual([]);
    expect((await classSubjects('jhs-1a', NOW)).length).toBeGreaterThan(0);
    expect((await academicRecord(promoted, NOW)).terms[0].results.length).toBeGreaterThan(0);
    as('usr-3');
    expect((await queryClasses(all)).data.map((c) => c.id)).toEqual(['jhs-2a']);
    expect((await studentDetail(promoted)).guardian_phone).toBeTruthy(); // now their class teacher
  });
  it('still takes late decisions, until the student has a record', async () => {
    as('usr-1');
    await saveOutcomes(next, [{ student_id: undecided, outcome: 'PROMOTED', next_class_id: 'jhs-2b' }]);
    expect((await studentDetail(undecided)).class_id).toBe('jhs-2b');
    await expect(saveTeaching(next, 'jhs-2a', { class_teacher_id: null, subjects: [] })).rejects.toMatchObject(CONFLICT);
    const term = await addTerm(next, { division: 'JHS', sequence: 1, name: 'Term 1', start_date: '2027-09-07', end_date: '2027-12-16' });
    nextTerm = term.id;
    await openTerm(nextTerm);
    const ctx = { academic_year_id: next, term_id: nextTerm, class_id: 'jhs-2a', subject_id: 'mathematics' };
    await saveResult(ctx, promoted, { class_score: 30, exam_score: 30, remark: null });
    await expect(saveOutcomes(next, [{ student_id: promoted, outcome: 'LEFT', next_class_id: null }])).rejects.toMatchObject(CONFLICT);
    await expect(deleteTerm(nextTerm)).rejects.toMatchObject(CONFLICT);
    expect(await findSession({ class_id: 'jhs-2a', date: '2027-09-08' })).toBeNull();
  });
  it('lets an admin place a student who has no class', async () => {
    as('usr-1');
    const waiting = (await queryStudents({ ...all, search: (await studentDetail(left)).admission_number })).data[0];
    expect(waiting.class_name).toBeNull();
    const place = { student_id: left, class_id: 'jhs-2b', start_date: '2027-09-10' };
    await expect(enrollStudent({ ...place, start_date: '2027-01-01' })).rejects.toMatchObject({ status: 422, details: [{ field: 'start_date' }] });
    await enrollStudent(place);
    expect(await studentDetail(left)).toMatchObject({ class_id: 'jhs-2b', status: 'ACTIVE' });
    await expect(enrollStudent(place)).rejects.toMatchObject(CONFLICT);
    // A JHS leaver may join the school's SHS, placed by an admin of both divisions only.
    const leaver = (await preparationStudents(next, finalClass))[0].student.id;
    await saveOutcomes(next, [{ student_id: leaver, outcome: 'COMPLETED', next_class_id: null }]);
    const shs = (await queryClasses({ ...all, search: 'SHS 1' })).data[0].id;
    as('usr-5');
    await expect(enrollStudent({ student_id: leaver, class_id: shs, start_date: '2027-09-10' })).rejects.toMatchObject({ status: 404 });
    as('usr-1');
    await enrollStudent({ student_id: leaver, class_id: shs, start_date: '2027-09-10' });
    expect(await studentDetail(leaver)).toMatchObject({ division: 'SHS', status: 'ACTIVE' });
    await setStudentStatus(leaver, 'ACTIVE');
  });
});
