import { afterEach, describe, expect, it } from 'vitest';
import type { AudienceType } from '../../types/announcement';
import { academicRecord } from './academicRecord';
import { announcementDetail, queryAnnouncements, saveAnnouncement } from './announcements';
import { queryAssignments } from './assignments';
import { classOptions, queryClasses } from './classes';
import { removePeriod } from './periods';
import { queryNotifications } from './notifications';
import { writeGrading, gradingNow } from './settings';
import { queryStudents, registerStudent, studentDetail } from './students';
import { addSubject, querySubjects } from './subjects';
import { queryTeachers } from './teachers';
import { getTimetable } from './timetable';

// Sample accounts (fixtures/auth.ts): a combined school's three admins, then one from each single-division school.
const BOTH = 'usr-1', JHS_HEAD = 'usr-5', SHS_HEAD = 'usr-6', JHS_ONLY = 'usr-7', SHS_ONLY = 'usr-8';
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const to = (audience_type: AudienceType, target_id: string | null = null) => ({ title: 'T', content: 'C', audiences: [{ audience_type, target_id }] });
const page = { page: 1, page_size: 1000 };
const NOT_FOUND = { status: 404 };
const OUT_OF_SCOPE = { status: 403, code: 'OUT_OF_SCOPE' };
afterEach(() => localStorage.clear());

describe('what each admin sees (§7.5, §8.1)', () => {
  it.each([[JHS_HEAD, 'JHS'], [SHS_HEAD, 'SHS'], [JHS_ONLY, 'JHS'], [SHS_ONLY, 'SHS']] as const)('%s sees only %s records', async (id, division) => {
    as(id);
    const [students, classes, assignments, notices] = await Promise.all([queryStudents(page), queryClasses(page), queryAssignments(page), queryNotifications(page)]);
    expect(new Set(students.data.map((s) => s.division))).toEqual(new Set([division]));
    expect(new Set(classes.data.map((c) => c.division))).toEqual(new Set([division]));
    expect(new Set(classOptions().map((c) => c.division))).toEqual(new Set([division]));
    expect(assignments.data.length).toBeGreaterThan(0);
    expect(assignments.data.every((a) => a.class.name.startsWith(division))).toBe(true);
    const other = division === 'JHS' ? /\bSHS \d/ : /\bJHS \d/;
    expect(notices.data.some((n) => other.test(n.message))).toBe(false);
  });

  it('gives an admin of both divisions everything', async () => {
    as(BOTH);
    expect(new Set((await queryClasses(page)).data.map((c) => c.division))).toEqual(new Set(['JHS', 'SHS']));
  });

  it('hides a class of the other division as if it did not exist', async () => {
    as(JHS_HEAD);
    await expect(getTimetable('shs-1-business')).rejects.toMatchObject(NOT_FOUND);
  });

  it('shows shared teachers and subjects as BOTH only in a combined school', async () => {
    as(JHS_HEAD);
    const shared = (await queryTeachers(page)).data.filter((t) => t.level === 'BOTH');
    expect(shared.length).toBeGreaterThan(0);
    expect(shared.every((t) => t.classes.every((c) => c.name.startsWith('JHS')))).toBe(true);
    expect((await querySubjects(page)).data.some((s) => s.level === 'BOTH')).toBe(true);
    as(JHS_ONLY);
    expect((await queryTeachers(page)).data.every((t) => t.level === 'JHS')).toBe(true);
    expect((await querySubjects(page)).data.every((s) => s.level === 'JHS')).toBe(true);
  });
});

describe('what one division’s head cannot change (§7.5, §10.10)', () => {
  const subject = { name: 'Test Subject', code: 'TST', category: 'CORE' as const, description: null };
  it('refuses the other division and what the whole school shares', async () => {
    as(JHS_HEAD);
    await expect(addSubject({ ...subject, level: 'SHS' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(addSubject({ ...subject, level: 'BOTH' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(writeGrading(gradingNow())).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(removePeriod('activity')).rejects.toMatchObject(OUT_OF_SCOPE);
    for (const audience of ['SCHOOL', 'STAFF', 'SHS'] as const)
      await expect(saveAnnouncement(null, to(audience))).rejects.toMatchObject(OUT_OF_SCOPE);
  });
  it('lets them read a whole-school notice but not edit it', async () => {
    as(JHS_HEAD);
    const notice = (await queryAnnouncements({ ...page, audience_type: 'SCHOOL' })).data[0];
    await expect(announcementDetail(notice.id)).resolves.toMatchObject({ id: notice.id });
    await expect(saveAnnouncement(notice.id, to('JHS'))).rejects.toMatchObject(OUT_OF_SCOPE);
  });
  it('lets the admin of a one-division school change everything', async () => {
    as(JHS_ONLY);
    await expect(writeGrading(gradingNow())).resolves.toBeTruthy();
    await expect(saveAnnouncement(null, to('SCHOOL'))).resolves.toMatchObject({ status: 'DRAFT' });
  });
  it('refuses to register a student into the other division', async () => {
    as(JHS_HEAD);
    const payload = { enrollment: { class_id: 'shs-1-business', academic_year_id: 'ay-2026-2027' }, admission_number: 'X-1', admission_date: '2026-09-08' };
    await expect(registerStudent(payload as never)).rejects.toMatchObject({ status: 422, details: [{ field: 'enrollment.class_id' }] });
  });
});

describe('a student who moved from JHS to SHS (§7.5)', () => {
  it('stays readable to the JHS head, with JHS results only, and keeps the whole history for the SHS head', async () => {
    as(JHS_HEAD);
    const [moved] = (await queryStudents({ ...page, moved_on: true })).data;
    expect(moved.division).toBe('SHS');
    expect((await queryStudents(page)).data.some((s) => s.id === moved.id)).toBe(false);
    const past = await studentDetail(moved.id);
    expect(past.academic_year).toBe(past.enrollment_history.find((e) => e.division === 'JHS')!.academic_year);
    // Every JHS year can be opened, and no SHS year.
    for (const e of past.enrollment_history) {
      const record = academicRecord(moved.id, e.academic_year_id);
      if (e.division === 'SHS') await expect(record).rejects.toMatchObject(NOT_FOUND);
      else expect(await record).toMatchObject({ class: { name: expect.stringContaining('JHS') }, terms: [{ term: { name: 'Term 1' } }, { term: { name: 'Term 2' } }, { term: { name: 'Term 3' } }] });
    }

    as(SHS_HEAD);
    const now = await studentDetail(moved.id);
    expect(now.admission_number).toBe(moved.admission_number);
    expect(now.academic_year).toBe('2026/2027');
    expect(now.enrollment_history.map((e) => e.division)).toContain('JHS');
    for (const e of now.enrollment_history) await expect(academicRecord(moved.id, e.academic_year_id)).resolves.toMatchObject({ class: { division: e.division } });
  });
  it('hides SHS students who were never in this JHS', async () => {
    as(BOTH);
    const shs = (await queryStudents({ ...page, division: 'SHS' })).data;
    as(JHS_HEAD);
    const moved = new Set((await queryStudents({ ...page, moved_on: true })).data.map((s) => s.id));
    await expect(studentDetail(shs.find((s) => !moved.has(s.id))!.id)).rejects.toMatchObject(NOT_FOUND);
  });
  it('does not happen in a one-division school', async () => {
    as(JHS_ONLY);
    expect((await queryStudents({ ...page, moved_on: true })).data).toEqual([]);
  });
});
