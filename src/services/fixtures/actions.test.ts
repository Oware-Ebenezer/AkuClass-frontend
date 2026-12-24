import { afterEach, describe, expect, it } from 'vitest';
import { addAssignment, assignmentDetail, patchAssignment, queryAssignments, setStatus } from './assignments';
import { addClass, classDetail, classOptions, patchClass, queryRoster } from './classes';
import { patchStudent, queryStudents, registerStudent, resetPassword, setStudentStatus, studentDetail } from './students';
import { addClassSubject, addSubject, patchSubject, querySubjects } from './subjects';
import { addTeacher, classSubjects, patchTeacher, queryTeachers, setClassTeacher, setSubjectTeacher, setTeacherStatus, teacherDetail } from './teachers';

// Creating, editing and status changes, with the refusals the backend must make (contract §7.5, §9, §10).
const BOTH = 'usr-1', JHS_HEAD = 'usr-5', SHS_HEAD = 'usr-6';
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const page = { page: 1, page_size: 1000 };
const OUT_OF_SCOPE = { status: 403, code: 'OUT_OF_SCOPE' };
const duplicate = (field: string) => ({ status: 409, details: [expect.objectContaining({ field, code: 'DUPLICATE' })] });
afterEach(() => localStorage.clear());

const teacher = (n: number) => ({ first_name: 'Esi', other_names: null, last_name: `Test${n}`, email: `esi${n}@example.com`, phone: '+233241234567', staff_number: `NEW-${n}` });
const enroll = (n: number, class_id: string) => registerStudent({
  first_name: 'Yaa', other_names: 'Afia', last_name: `Test${n}`, date_of_birth: '2013-01-01', gender: 'FEMALE', admission_number: `T-${n}`, admission_date: '2026-09-15',
  email: null, phone: null, address: null, photo_file_id: null, guardian_name: 'Kofi', guardian_relationship: null, guardian_phone: '+233201234567', guardian_email: null, guardian_address: null,
  enrollment: { class_id, academic_year_id: 'ay-2026-2027' },
});

describe('classes', () => {
  it('creates a class, gives it a subject, teachers and a student', async () => {
    as(BOTH);
    const cls = await addClass({ name: 'JHS 1Z', level: 'JHS 1', section: 'Z' });
    expect(cls).toMatchObject({ division: 'JHS', class_teacher: null, status: 'ACTIVE' });
    const subject = (await querySubjects({ ...page, level: 'JHS', status: 'ACTIVE' })).data[0];
    const { teacher: t } = await addTeacher(teacher(1));
    expect(await teacherDetail(t.id)).toMatchObject({ level: null, classes: [] });
    const link = await addClassSubject(cls.id, subject.id);
    expect(link).toMatchObject({ teacher: null, teacher_assignment_id: null });
    await expect(addClassSubject(cls.id, subject.id)).rejects.toMatchObject({ status: 409 });
    await setSubjectTeacher(link.id, t.id);
    await setClassTeacher(cls.id, t.id);
    expect(await teacherDetail(t.id)).toMatchObject({ level: 'JHS', subjects: [subject.name], classes: [{ id: cls.id, is_class_teacher: true }] });
    await enroll(1, cls.id);
    expect((await queryRoster(cls.id, page)).data).toHaveLength(1);
    expect((await classDetail(cls.id)).student_count).toBe(1);
    expect((await setSubjectTeacher(link.id, null)).teacher).toBeNull();
  });
  it('refuses a name in use, another division, and closing a class with active students', async () => {
    as(JHS_HEAD);
    await expect(addClass({ name: 'jhs 1a', level: 'JHS 1', section: 'A' })).rejects.toMatchObject(duplicate('name'));
    await expect(addClass({ name: 'SHS 1 New', level: 'SHS 1', section: 'New' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(patchClass('shs-1-business', { name: 'X' })).rejects.toMatchObject({ status: 404 });
    await expect(patchClass(classOptions()[0].id, { status: 'INACTIVE' })).rejects.toMatchObject({ status: 409 });
  });
  it('takes no students while inactive', async () => {
    as(BOTH);
    const cls = await addClass({ name: 'SHS 2 Spare', level: 'SHS 2', section: 'Spare' });
    await patchClass(cls.id, { status: 'INACTIVE' });
    expect(classOptions('ACTIVE').some((c) => c.id === cls.id)).toBe(false);
    await expect(enroll(2, cls.id)).rejects.toMatchObject({ status: 422 });
  });
});

describe('teachers', () => {
  it('shows a new teacher to each division, and refuses a repeated staff number or email', async () => {
    as(JHS_HEAD);
    const made = await addTeacher(teacher(3));
    expect(made.account).toMatchObject({ username: 'esi3@example.com' });
    expect(made.account.temporary_password).toHaveLength(10);
    await expect(addTeacher({ ...teacher(4), staff_number: 'new-3' })).rejects.toMatchObject(duplicate('staff_number'));
    await expect(addTeacher({ ...teacher(4), email: 'esi3@example.com' })).rejects.toMatchObject(duplicate('email'));
    as(SHS_HEAD);
    expect((await queryTeachers({ ...page, search: 'NEW-3' })).data).toHaveLength(1);
  });
  it("lets one division's head change only teachers who do not teach in the other", async () => {
    as(JHS_HEAD);
    const all = (await queryTeachers(page)).data;
    const shared = all.find((t) => t.level === 'BOTH')!;
    const own = all.find((t) => t.level === 'JHS' && t.status === 'ACTIVE')!;
    await expect(setTeacherStatus(shared.id, 'INACTIVE')).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(patchTeacher(shared.id, { last_name: 'X' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await setTeacherStatus(own.id, 'SUSPENDED');
    expect((await teacherDetail(own.id)).status).toBe('SUSPENDED');
    await expect(setClassTeacher(classOptions()[0].id, own.id)).rejects.toMatchObject({ status: 422 });
    await setTeacherStatus(own.id, 'ACTIVE');
  });
});

describe('students', () => {
  it('changes only what was sent, and keeps the username when the admission number is corrected', async () => {
    as(BOTH);
    const s = (await queryStudents(page)).data[0];
    const before = await studentDetail(s.id);
    const { username } = await resetPassword(s.id);
    await patchStudent(s.id, { admission_number: 'FIXED-1', other_names: 'Kwame', guardian_phone: '+233209999999' });
    const after = await studentDetail(s.id);
    expect(after).toMatchObject({ admission_number: 'FIXED-1', other_names: 'Kwame', first_name: before.first_name, guardian_phone: '+233209999999', guardian_name: before.guardian_name, enrollment_history: before.enrollment_history });
    expect(after.display_name).toBe(`${before.first_name} Kwame ${before.last_name}`);
    expect((await resetPassword(s.id)).username).toBe(username);
    const other = (await queryStudents(page)).data.find((x) => x.id !== s.id)!;
    await expect(patchStudent(other.id, { admission_number: 'fixed-1' })).rejects.toMatchObject(duplicate('admission_number'));
  });
  it('keeps a student who moved on read-only for the JHS head', async () => {
    as(JHS_HEAD);
    const moved = (await queryStudents({ ...page, moved_on: true })).data[0];
    await expect(patchStudent(moved.id, { last_name: 'X' })).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(setStudentStatus(moved.id, 'INACTIVE')).rejects.toMatchObject(OUT_OF_SCOPE);
    await expect(resetPassword(moved.id)).rejects.toMatchObject(OUT_OF_SCOPE);
  });
});

describe('subjects', () => {
  it('lets a head change only subjects of their own division', async () => {
    as(JHS_HEAD);
    const all = (await querySubjects(page)).data;
    await expect(patchSubject('physics', { name: 'X' })).rejects.toMatchObject({ status: 404 });
    const taken = all.find((s) => s.code !== 'ENG' && s.class_count > 0)!;
    await expect(patchSubject(taken.id, { code: 'eng' })).rejects.toMatchObject(duplicate('code'));
    await patchSubject(taken.id, { name: 'Renamed Subject' });
    const cls = classOptions();
    expect((await Promise.all(cls.map((c) => classSubjects(c.id)))).flat().some((x) => x.subject.name === 'Renamed Subject')).toBe(true);
    as(BOTH);
    await expect(patchSubject(taken.id, { level: 'SHS' })).rejects.toMatchObject({ status: 409 });
  });
  it('keeps the same subject once for each division, and the code optional', async () => {
    as(BOTH);
    const english = (await querySubjects({ ...page, search: 'english language' })).data;
    expect(english.map((s) => s.level).sort()).toEqual(['JHS', 'SHS']);
    const music = { name: 'Music', code: null, category: 'CORE' as const, description: null };
    const jhs = await addSubject({ ...music, level: 'JHS' });
    const shs = await addSubject({ ...music, level: 'SHS' });
    expect([jhs.code, shs.code]).toEqual([null, null]);
    await expect(addSubject({ ...music, level: 'JHS' })).rejects.toMatchObject(duplicate('name'));
    await expect(patchSubject(shs.id, { level: 'JHS' })).rejects.toMatchObject(duplicate('name'));
    await expect(patchSubject(jhs.id, { category: 'VISUAL_ARTS' })).rejects.toMatchObject({ status: 422, details: [{ field: 'category' }] });
  });
  it('assigns only active subjects of the right division', async () => {
    as(BOTH);
    const shs = await addSubject({ name: 'Geography', code: 'GEO', level: 'SHS', category: 'GENERAL_ARTS', description: null });
    await expect(addClassSubject('jhs-1a', shs.id)).rejects.toMatchObject({ status: 422 });
    await patchSubject(shs.id, { status: 'INACTIVE' });
    await expect(addClassSubject('shs-1-business', shs.id)).rejects.toMatchObject({ status: 422 });
  });
});

describe('assignments', () => {
  it('edits a draft, and refuses a closed one or a new maximum after grading', async () => {
    as(BOTH);
    const pair = (await classSubjects('jhs-1a')).find((x) => x.teacher_assignment_id)!;
    const made = await addAssignment({ title: 'Draft', teacher_assignment_id: pair.teacher_assignment_id!, category: 'HOMEWORK', max_score: 20, instructions: 'Old', deadline: '2027-01-10T16:00:00.000Z' });
    await patchAssignment(made.id, { max_score: 25, instructions: null });
    expect(await assignmentDetail(made.id)).toMatchObject({ title: 'Draft', max_score: 25, instructions: null });
    const live = (await queryAssignments({ ...page, status: 'PUBLISHED' })).data;
    const graded = (await Promise.all(live.map((a) => assignmentDetail(a.id)))).find((a) => a.summary.graded > 0)!;
    await expect(patchAssignment(graded.id, { max_score: graded.max_score + 1 })).rejects.toMatchObject({ status: 409 });
    await patchAssignment(graded.id, { title: 'New title' });
    await setStatus(graded.id, 'CLOSED');
    await expect(patchAssignment(graded.id, { title: 'Later' })).rejects.toMatchObject({ status: 409 });
  });
});
