import { afterEach, describe, expect, it } from 'vitest';
import { toSession } from '../../context/session';
import { academicRecord } from './academicRecord';
import { academicYears } from './academicYears';
import { me } from './auth';
import { correctionsOf, queryResults, saveResult } from './results';
import { gradingNow, writeGrading } from './settings';
import { queryStudents } from './students';

const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
afterEach(() => localStorage.clear());

const context = { academic_year_id: 'ay-2026-2027', term_id: 'ay-2026-2027-jhs-1', class_id: 'jhs-1a', subject_id: 'mathematics' };
const list = { page: 1, page_size: 100 };
const scores = { class_score: 40, exam_score: 40, remark: null };

describe('terms (§9.6)', () => {
  it.each([
    ['usr-1', '2026/2027 · JHS Term 1 · SHS Semester 1', ['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2']],
    ['usr-5', '2026/2027 · Term 1', ['Term 1', 'Term 2', 'Term 3']], ['usr-8', '2026/2027 · Semester 1', ['Semester 1', 'Semester 2']],
  ])('%s sees only the calendar of their divisions', async (id, period, names) => {
    as(id);
    const session = toSession(await me());
    const year = (await academicYears())[0];
    expect(session.period).toBe(period);
    expect(year.terms.map((t) => t.name)).toEqual(names);
    // The two sources agree on what is active.
    expect(session.year?.id).toBe(year.id);
    expect(session.terms.map((t) => t.id)).toEqual(year.terms.filter((t) => t.status === 'ACTIVE').map((t) => t.id));
  });
});

describe('results and their term (§9.18, §10.8)', () => {
  it('can change freely only while the term is active, and must fit the class', async () => {
    as('usr-1');
    const student = (await queryResults({ ...context, ...list })).data[0].student_id;
    await expect(saveResult(context, student, scores)).resolves.toMatchObject({ total: 80 });
    await expect(saveResult({ ...context, term_id: 'ay-2026-2027-jhs-2' }, student, scores)).rejects.toMatchObject({ status: 409 });
    await expect(queryResults({ ...context, ...list, term_id: 'ay-2026-2027-shs-1' })).rejects.toMatchObject({ status: 422 });
  });

  it('keep their grade after the term closes, whatever the grading becomes', async () => {
    as('usr-1');
    const student = (await queryStudents({ ...list, class_id: 'jhs-2a' })).data[0].id;
    const read = async () => (await Promise.all(['ay-2025-2026', 'ay-2026-2027'].map((y) => academicRecord(student, y)))).map((r) => r.terms[0].results.map((x) => x.grade));
    const before = gradingNow();
    const [closed, active] = await read();
    await writeGrading({ ...before, grade_bands: [{ min_total: 0, grade: 'Z', label: 'Same for all' }] });
    const [closedAfter, activeAfter] = await read();
    await writeGrading(before);
    expect(closed.length).toBeGreaterThan(0);
    expect(closedAfter).toEqual(closed);
    expect(activeAfter).toEqual(active.map(() => 'Z'));
  });
});

describe('a correction after the term closed (§9.31)', () => {
  const old = { ...context, academic_year_id: 'ay-2025-2026', term_id: 'ay-2025-2026-jhs-3' };
  it('needs a reason, keeps the old marks, and is only for admins', async () => {
    as('usr-1');
    const row = (await queryResults({ ...old, ...list })).data.find((r) => r.result_id)!;
    expect(row.corrected).toBe(false);
    await expect(saveResult(old, row.student_id, scores)).rejects.toMatchObject({ status: 422, details: [{ field: 'reason' }] });
    expect(await saveResult(old, row.student_id, { ...scores, reason: ' Script marked again ' })).toMatchObject({ total: 80, corrected: true });
    await saveResult(old, row.student_id, { ...scores, exam_score: 41, reason: 'Second check' });
    const [second, first] = await correctionsOf(row.result_id!);
    expect(second).toMatchObject({ old_exam_score: 40, new_exam_score: 41, reason: 'Second check' });
    expect(first).toMatchObject({ old_class_score: row.class_score, new_class_score: 40, reason: 'Script marked again', corrected_by: { id: 'usr-1' } });
    as('usr-3');
    await expect(saveResult(old, row.student_id, { ...scores, reason: 'Mine' })).rejects.toMatchObject({ status: 409 });
    as('usr-6');
    await expect(correctionsOf(row.result_id!)).rejects.toMatchObject({ status: 404 });
  });
});

it('gives a year the student was not enrolled in as not found (§10.2.2)', async () => {
  as('usr-1');
  const student = (await queryStudents({ ...list, class_id: 'jhs-1a' })).data[0].id;
  await expect(academicRecord(student, 'ay-2025-2026')).rejects.toMatchObject({ status: 404 });
});
