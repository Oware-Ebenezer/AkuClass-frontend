import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { todayIso } from '../../utils/format';
import { academicRecord } from './academicRecord';
import { schoolYears } from './calendarStore';
import { announcementDetail, myAnnouncements, queryAnnouncements, saveAnnouncement, setStatus as setNoticeStatus } from './announcements';
import { addAssignment, assignmentDetail, gradeSubmission, patchAssignment, queryAssignments, querySubmissions, setStatus } from './assignments';
import { findSession, patchRecord, takeRollCall } from './attendance';
import { me } from './auth';
import { classDetail, patchClass, queryClasses, queryRoster } from './classes';
import { csvFor } from './exports';
import { queryNotifications } from './notifications';
import { queryResults, releaseResults, saveResult } from './results';
import { writeGrading, gradingNow } from './settings';
import { patchStudent, queryStudents, studentDetail } from './students';
import { querySubjects } from './subjects';
import { queryTeachers, setSubjectTeacher, subjectsOfClass } from './teachers';
import { myClasses, myTimetable, teacherDashboard } from './teaching';
import { getTimetable } from './timetable';

// usr-3 is t-1: class teacher of JHS 1A, and teaches Mathematics in JHS 1A and JHS 1D.
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const OWN = 'jhs-1a', TAUGHT = 'jhs-1d', OTHER = 'jhs-1b', MATHS = 'mathematics';
const all = { page: 1, page_size: 1000 };
const NOT_FOUND = { status: 404 }, FORBIDDEN = { status: 403, code: 'FORBIDDEN' }, OUT_OF_SCOPE = { status: 403, code: 'OUT_OF_SCOPE' };
const term = 'ay-2026-2027-jhs-1';
const ctx = (class_id: string, subject_id = MATHS) => ({ academic_year_id: 'ay-2026-2027', term_id: term, class_id, subject_id });
const scores = { class_score: 40, exam_score: 30, remark: null };
const otherSubject = (classId: string) => subjectsOfClass(classId).find((s) => s.subject.id !== MATHS)!.subject.id;
const newWork = { title: 'T', category: 'HOMEWORK' as const, max_score: 10, instructions: null, deadline: '2026-12-30T10:00:00Z' };
afterEach(() => localStorage.clear());
// The sample backend pauses before each answer, to look real on screen. Not needed here.
beforeAll(() => { vi.stubGlobal('setTimeout', (run: () => void) => { queueMicrotask(run); return 0; }); });
afterAll(() => { vi.unstubAllGlobals(); });

describe('a teacher’s classes (§7.6)', () => {
  it('are those they lead or teach in, with the active term of that division', async () => {
    as('usr-3');
    expect((await me()).academic_context?.terms.map((t) => t.id)).toEqual([term]);
    const mine = await myClasses();
    expect(mine.map((c) => [c.class.id, c.is_class_teacher, c.subjects.map((s) => s.subject.id)])).toEqual([[OWN, true, [MATHS]], [TAUGHT, false, [MATHS]]]);
    expect((await queryClasses(all)).data.map((c) => c.id)).toEqual([OWN, TAUGHT]);
    await expect(classDetail(OTHER)).rejects.toMatchObject(NOT_FOUND);
    await expect(getTimetable(OTHER)).rejects.toMatchObject(NOT_FOUND);
  });

  it('show the whole student only to the class teacher', async () => {
    as('usr-3');
    const own = (await queryRoster(OWN, all)).data[0];
    const taught = (await queryRoster(TAUGHT, all)).data[0];
    expect((await studentDetail(own.id)).guardian_phone).toBeTruthy();
    expect((await academicRecord(own.id, schoolYears()[0].id)).terms[0].attendance).not.toBeNull();
    expect(Object.keys(taught).sort()).toEqual(['admission_number', 'class_id', 'class_name', 'display_name', 'division', 'gender', 'id', 'last_year', 'photo_url']);
    const limited = await studentDetail(taught.id);
    for (const key of ['guardian_phone', 'phone', 'email', 'address', 'attendance_rate', 'date_of_birth']) expect(limited).not.toHaveProperty(key);
    const record = await academicRecord(taught.id, schoolYears()[0].id);
    expect(record.terms.every((t) => t.attendance === null && t.results.every((r) => r.subject.id === MATHS))).toBe(true);
    await expect(patchStudent(own.id, { first_name: 'X' })).rejects.toMatchObject(OUT_OF_SCOPE);
    as('usr-1');
    const stranger = (await queryRoster('jhs-2c', all)).data[0];
    as('usr-3');
    await expect(studentDetail(stranger.id)).rejects.toMatchObject(NOT_FOUND);
  });

  it('are empty for a teacher without any', async () => {
    as('usr-9');
    expect(await myClasses()).toEqual([]);
    expect((await me()).academic_context?.terms).toEqual([]);
    expect((await queryClasses(all)).data).toEqual([]);
    expect((await myTimetable()).entries).toEqual([]);
  });
});

describe('what only an admin may do (§7.6)', () => {
  it('refuses a teacher', async () => {
    as('usr-3');
    for (const run of [
      () => queryStudents(all), () => queryTeachers(all), () => querySubjects(all), () => patchClass(OWN, { name: 'X' }), () => writeGrading(gradingNow()),
      () => releaseResults({ class_id: OWN, term_id: term }), () => setSubjectTeacher(subjectsOfClass(OWN)[0].id, null),
      () => csvFor('/students', {}), () => csvFor('/classes', {}), () => csvFor('/announcements', {}), () => csvFor('/assignments', {}),
    ]) await expect(run()).rejects.toMatchObject(FORBIDDEN);
  });
  it('lets a teacher export results they can read', async () => {
    as('usr-3');
    expect((await csvFor('/results', ctx(TAUGHT))).size).toBeGreaterThan(50);
    await expect(csvFor('/results', ctx(OTHER))).rejects.toMatchObject(NOT_FOUND);
  });
});

describe('the register (§7.6)', () => {
  it('is taken and corrected by the class teacher only, not before the first term', async () => {
    as('usr-3');
    await expect(findSession({ class_id: TAUGHT, date: '2026-10-05' })).rejects.toMatchObject(OUT_OF_SCOPE);
    const roll = (await queryRoster(OWN, all)).data.filter((s) => s.status === 'ACTIVE');
    const records = roll.map((s) => ({ student_id: s.id, status: 'PRESENT' as const, arrival_time: null, note: null }));
    await expect(takeRollCall({ class_id: OWN, date: '2026-09-05', records })).rejects.toMatchObject({ status: 422, details: [{ field: 'date' }] }); // a Saturday before term
    await takeRollCall({ class_id: OWN, date: todayIso(), records });
    const session = await findSession({ class_id: OWN, date: todayIso() });
    expect(session?.recorded_by?.id).toBe('usr-3');
    expect((await patchRecord(session!.records[0].id, { status: 'LATE', arrival_time: '08:20', note: null })).status).toBe('LATE');
    const before = await findSession({ class_id: OWN, date: '2026-09-04' }); // a Friday before term
    await expect(patchRecord(before!.records[0].id, { status: 'LATE', arrival_time: null, note: null })).rejects.toMatchObject({ status: 422 });
    expect((await csvFor(`/attendance/sessions/${encodeURIComponent(session!.id)}`, {})).size).toBeGreaterThan(50);
  });
});

describe('assignments (§7.6)', () => {
  it('can be set only for a subject they teach', async () => {
    as('usr-3');
    const made = await addAssignment({ ...newWork, teacher_assignment_id: `t-1:${TAUGHT}:${MATHS}` });
    expect(made).toMatchObject({ class: { id: TAUGHT }, subject: { id: MATHS, code: 'MAT' }, teacher: { id: 't-1' } });
    const other = subjectsOfClass(OWN).find((s) => s.teacher && s.teacher.id !== 't-1')!;
    await expect(addAssignment({ ...newWork, teacher_assignment_id: other.teacher_assignment_id! })).rejects.toMatchObject(OUT_OF_SCOPE);
    expect((await queryAssignments(all)).data.every((a) => a.subject.id === MATHS && [OWN, TAUGHT].includes(a.class.id))).toBe(true);
  });

  it('pass to the new teacher, while the previous one can only read them', async () => {
    as('usr-3');
    const { id } = await addAssignment({ ...newWork, teacher_assignment_id: `t-1:${TAUGHT}:${MATHS}` });
    await setStatus(id, 'PUBLISHED');
    const link = subjectsOfClass(TAUGHT).find((s) => s.teacher?.id === 't-1')!;
    as('usr-1');
    await setSubjectTeacher(link.id, 't-2');
    as('usr-3');
    expect((await assignmentDetail(id)).teacher?.id).toBe('t-1');
    expect((await querySubmissions(id, all)).data.length).toBeGreaterThan(0);
    await expect(patchAssignment(id, { title: 'X' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(setStatus(id, 'CLOSED')).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(gradeSubmission(`${id}:x`, { score: 1, feedback: null })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(classDetail(TAUGHT)).rejects.toMatchObject(NOT_FOUND);
    as('usr-1');
    await setSubjectTeacher(link.id, 't-1');
  });
});

describe('results (§7.6)', () => {
  it('are read by the class teacher in every subject, and entered only by the subject’s teacher', async () => {
    as('usr-3');
    const theirs = otherSubject(OWN);
    const student = (await queryResults({ ...ctx(OWN, theirs), ...all })).data[0].student_id;
    await expect(saveResult(ctx(OWN, theirs), student, scores)).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(queryResults({ ...ctx(TAUGHT, otherSubject(TAUGHT)), ...all })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(queryResults({ ...ctx(OTHER), ...all })).rejects.toMatchObject(NOT_FOUND);
    expect((await saveResult(ctx(OWN), student, scores)).class_score).toBe(40);
  });

  it('are corrected only by an admin after they are published', async () => {
    as('usr-1');
    await releaseResults({ class_id: TAUGHT, term_id: term });
    const student = (await queryResults({ ...ctx(TAUGHT), ...all })).data[0].student_id;
    as('usr-3');
    await expect(saveResult(ctx(TAUGHT), student, scores)).rejects.toMatchObject({ status: 409 });
    as('usr-1');
    expect((await saveResult(ctx(TAUGHT), student, scores)).exam_score).toBe(30);
  });
});

describe('announcements (§7.6, §10.10)', () => {
  const notice = (audience_type: 'CLASS' | 'SCHOOL' | 'JHS', target_id: string | null) => ({ title: 'T', content: 'C', audiences: [{ audience_type, target_id }] });
  it('go only to their own classes, and stay theirs to change', async () => {
    as('usr-3');
    for (const p of [notice('SCHOOL', null), notice('JHS', null), notice('CLASS', OTHER)]) await expect(saveAnnouncement(null, p)).rejects.toMatchObject(OUT_OF_SCOPE);
    const mine = await saveAnnouncement(null, notice('CLASS', TAUGHT));
    expect(mine.author.id).toBe('usr-3');
    await setNoticeStatus(mine.id, 'PUBLISHED');
    expect((await queryAnnouncements(all)).data.every((a) => a.author.id === 'usr-3')).toBe(true);

    const forMe = (await myAnnouncements(all)).data;
    expect(forMe.every((a) => a.status === 'PUBLISHED' && a.audiences.some((x) => ['SCHOOL', 'STAFF', 'JHS'].includes(x.audience_type) || [OWN, TAUGHT].includes(x.target_id ?? '')))).toBe(true);
    const notMine = forMe.find((a) => a.author.id !== 'usr-3')!;
    expect((await announcementDetail(notMine.id)).content).toBeTruthy();
    await expect(setNoticeStatus(notMine.id, 'ARCHIVED')).rejects.toMatchObject(OUT_OF_SCOPE);
  });
});

describe('the teacher dashboard (§10.12)', () => {
  it('agrees with the screens it links to', async () => {
    as('usr-3');
    const d = await teacherDashboard();
    const week = (await myTimetable()).entries;
    const day = new Date(`${d.date}T00:00:00`).getDay();
    expect(d.lessons.length).toBe(week.filter((l) => l.day_of_week === day).length);
    expect(week.length).toBeGreaterThan(0);
    expect(d.roll_calls.map((c) => c.class.id)).toEqual([OWN]);
    expect(d.to_mark.assignments.length).toBeLessThanOrEqual(5);
    expect([...d.to_mark.assignments].sort((a, b) => a.deadline.localeCompare(b.deadline))).toEqual(d.to_mark.assignments);
    expect(d.results.map((r) => [r.class.id, r.subject.id])).toEqual([[OWN, MATHS], [TAUGHT, MATHS]]);
    const notes = (await queryNotifications(all)).data;
    expect(notes.some((n) => n.reference_type === 'TEACHER')).toBe(false);
  });
  it('is not for an admin', async () => {
    as('usr-1');
    await expect(teacherDashboard()).rejects.toMatchObject({ status: 403 });
  });
});
