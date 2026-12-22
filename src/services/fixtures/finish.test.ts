import { afterEach, describe, expect, it } from 'vitest';
import { todayIso } from '../../utils/format';
import { queryAssignments } from './assignments';
import { findSession, patchRecord, takeRollCall } from './attendance';
import { csvCell, csvFor } from './exports';
import { releaseResults, resultsSummary } from './results';
import { queryStudents } from './students';

// Roll calls, publishing results and exports, with the refusals the backend must make (contract §7.5, §10).
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const BOTH = 'usr-1', JHS_HEAD = 'usr-5';
afterEach(() => localStorage.clear());
const lines = async (b: Blob) => (await b.text()).replace(/^\uFEFF/, '').trimEnd().split('\r\n');

describe('taking a roll call', () => {
  const roll = async (class_id: string) => (await queryStudents({ page: 1, page_size: 500, class_id, status: 'ACTIVE' })).data;
  const present = { status: 'PRESENT' as const, arrival_time: null, note: null };

  it('saves the whole class once, and can then be corrected', async () => {
    as(BOTH);
    const date = todayIso();
    expect(await findSession({ class_id: 'jhs-1a', date })).toBeNull();
    const records = (await roll('jhs-1a')).map((s, i) => ({ student_id: s.id, ...present, ...(i === 0 && { status: 'LATE' as const, arrival_time: '08:15' }) }));
    await takeRollCall({ class_id: 'jhs-1a', date, records });
    const session = (await findSession({ class_id: 'jhs-1a', date }))!;
    expect(session).toMatchObject({ recorded_by: { id: BOTH }, summary: { enrolled: records.length, present: records.length - 1, late: 1, absent: 0 } });
    expect(session.records.find((r) => r.status === 'LATE')).toMatchObject({ student_id: records[0].student_id, arrival_time: '08:15' });
    await expect(takeRollCall({ class_id: 'jhs-1a', date, records })).rejects.toMatchObject({ status: 409 });
    await patchRecord(session.records[0].id, { status: 'ABSENT', arrival_time: null, note: 'Ill' });
    expect((await findSession({ class_id: 'jhs-1a', date }))!.summary.absent).toBe(1);
    expect(await lines(await csvFor(`/attendance/sessions/${encodeURIComponent(session.id)}`, {}))).toHaveLength(records.length + 1);
  });

  it('refuses a missing student, a future date and another division', async () => {
    as(JHS_HEAD);
    const records = (await roll('jhs-1c')).map((s) => ({ student_id: s.id, ...present }));
    await expect(takeRollCall({ class_id: 'jhs-1c', date: todayIso(), records: records.slice(1) })).rejects.toMatchObject({ status: 422 });
    await expect(takeRollCall({ class_id: 'jhs-1c', date: '2999-01-01', records })).rejects.toMatchObject({ status: 422 });
    await expect(takeRollCall({ class_id: 'shs-1-business', date: todayIso(), records: [] })).rejects.toMatchObject({ status: 404 });
    expect(await findSession({ class_id: 'jhs-1c', date: todayIso() })).toBeNull();
  });
});

describe('publishing results', () => {
  const at = (term_id: string, class_id = 'jhs-2a') => ({ academic_year_id: 'ay-2026-2027', term_id, class_id, subject_id: 'mathematics' });
  it('releases a class once, for its own term', async () => {
    as(BOTH);
    const term = 'ay-2026-2027-jhs-1';
    expect((await resultsSummary(at(term))).released_at).toBeNull();
    await releaseResults({ class_id: 'jhs-2a', term_id: term });
    expect((await resultsSummary(at(term))).released_at).toBeTruthy();
    expect((await resultsSummary(at(term, 'jhs-2b'))).released_at).toBeNull();
    await expect(releaseResults({ class_id: 'jhs-2a', term_id: term })).rejects.toMatchObject({ status: 409 });
    await expect(releaseResults({ class_id: 'jhs-2a', term_id: 'ay-2026-2027-jhs-2' })).rejects.toMatchObject({ status: 409 });
    await expect(releaseResults({ class_id: 'jhs-2a', term_id: 'ay-2026-2027-shs-1' })).rejects.toMatchObject({ status: 422 });
    as(JHS_HEAD);
    await expect(releaseResults({ class_id: 'shs-1-business', term_id: 'ay-2026-2027-shs-1' })).rejects.toMatchObject({ status: 404 });
  });
});

describe('exports', () => {
  it('quote cells and stop formulas, but keep numbers and phone numbers', () => {
    expect(['=1+1', '@x', '-Ama', 'a,b', 'say "hi"', '+233241234567', -5, null].map(csvCell)).toEqual(["'=1+1", "'@x", "'-Ama", '"a,b"', '"say ""hi"""', '+233241234567', '-5', '']);
  });
  it('hold every filtered row, and only what the admin may see', async () => {
    as(BOTH);
    const jhs = (await queryStudents({ page: 1, page_size: 1, division: 'JHS' })).pagination.total;
    expect(await lines(await csvFor('/students', { division: 'JHS' }))).toHaveLength(jhs + 1);
    as(JHS_HEAD);
    expect(await lines(await csvFor('/students', {}))).toHaveLength(jhs + 1);
    expect((await lines(await csvFor('/classes', {}))).some((l) => l.startsWith('SHS'))).toBe(false);
  });
  it.each(['/teachers', '/classes', '/subjects', '/announcements', '/assignments', '/results'])('%s has a header and rows', async (path) => {
    as(BOTH);
    const [header, ...rows] = await lines(await csvFor(path, path === '/results' ? { academic_year_id: 'ay-2026-2027', term_id: 'ay-2026-2027-jhs-1', class_id: 'jhs-1a', subject_id: 'mathematics' } : {}));
    expect(header.split(',').length).toBeGreaterThan(4);
    expect(rows.length).toBeGreaterThan(5);
  });
  it('hold every learner of an assignment', async () => {
    as(BOTH);
    const a = (await queryAssignments({ page: 1, page_size: 100, status: 'PUBLISHED' })).data.find((x) => x.expected_count > 5)!;
    expect(await lines(await csvFor(`/assignments/${a.id}/submissions`, {}))).toHaveLength(a.expected_count + 1);
  });
});
