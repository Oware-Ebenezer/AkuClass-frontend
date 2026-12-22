import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { queryAuditLog } from './auditLog';
import { changePassword, login, me } from './auth';
import { addYear, addTerm, openTerm, openYear } from './calendar';
import { academicYears } from './academicYears';
import { addClass, queryClasses } from './classes';
import { queryResults, saveResult } from './results';
import { addAdmin, addSchool, adminsOf, patchAdmin, patchSchool, platformDashboard, querySchools, resetAdminPassword, schoolDetail, setAdminStatus, setSchoolStatus } from './schools';
import { gradingNow, readGrading, writeGrading } from './settings';
import { addClassSubject } from './subjects';
import { queryStudents, registerStudent } from './students';
import { queryTeachers } from './teachers';

const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const all = { page: 1, page_size: 100 };
const FORBIDDEN = { status: 403, code: 'FORBIDDEN' };
const newSchool = (code: string) => ({ name: `School ${code}`, code, school_type: 'JHS_SHS' as const, address: null, phone: null, email: null });
const person = (email: string, administrative_scope: 'JHS' | 'SHS' | 'BOTH' = 'BOTH') => ({ first_name: 'Esi', other_names: null, last_name: 'Tawiah', email, administrative_scope });
const pupil = (admission_number: string) => ({
  first_name: 'Efua', other_names: null, last_name: 'Osei', date_of_birth: '2014-02-01', gender: 'FEMALE' as const, admission_number, admission_date: '2026-09-08', email: null, phone: null, address: null, photo_file_id: null,
  guardian_name: 'Yaa Osei', guardian_relationship: null, guardian_phone: '+233244000000', guardian_email: null, guardian_address: null,
});
afterEach(() => localStorage.clear());
beforeAll(() => { vi.stubGlobal('setTimeout', (run: () => void) => { queueMicrotask(run); return 0; }); });
afterAll(() => { vi.unstubAllGlobals(); });

describe('who may do what (§7.1)', () => {
  it('keeps a Super Admin out of every school’s records', async () => {
    as('usr-11');
    expect(await me()).toMatchObject({ role: 'SUPER_ADMIN', school: null, academic_context: null });
    for (const run of [() => queryStudents(all), () => queryTeachers(all), () => queryClasses(all), () => readGrading(), () => writeGrading(gradingNow())]) await expect(run()).rejects.toMatchObject(FORBIDDEN);
  });
  it.each(['usr-1', 'usr-3', 'usr-10'])('refuses the platform to %s', async (id) => {
    as(id);
    for (const run of [
      () => querySchools(all), () => schoolDetail('sch-1'), () => addSchool(newSchool('NOPE01')), () => patchSchool('sch-1', { name: 'X' }), () => setSchoolStatus('sch-1', 'SUSPENDED'), () => adminsOf('sch-1'),
      () => addAdmin('sch-1', person('x@example.com')), () => patchAdmin('usr-1', { first_name: 'X' }), () => setAdminStatus('usr-1', 'INACTIVE'), () => resetAdminPassword('usr-1'), () => queryAuditLog(all), () => platformDashboard(),
    ]) await expect(run()).rejects.toMatchObject(FORBIDDEN);
  });
});

describe('schools (§10.18)', () => {
  it('have a unique code of 3 to 10 letters and digits, fixed once there are students', async () => {
    as('usr-11');
    for (const code of ['AB', 'HAS SPACE', 'DOT.1', 'ELEVENCHARS']) await expect(addSchool(newSchool(code))).rejects.toMatchObject({ status: 422, details: [{ field: 'code' }] });
    await expect(addSchool(newSchool('akc0482'))).rejects.toMatchObject({ status: 409, details: [{ field: 'code' }] });
    const { id } = await addSchool(newSchool('new01'));
    expect(await schoolDetail(id)).toMatchObject({ code: 'NEW01', status: 'ACTIVE', active_academic_year: null, counts: { students: 0, teachers: 0, active_admins: 0 } });
    await patchSchool(id, { code: 'NEW02' });
    expect((await schoolDetail(id)).code).toBe('NEW02');
    await expect(patchSchool('sch-1', { code: 'OTHER1' })).rejects.toMatchObject({ status: 409, details: [{ field: 'code' }] });
  });

  it('can gain a division, but not lose one that is in use (§8.1)', async () => {
    as('usr-11');
    await patchSchool('sch-2', { school_type: 'JHS_SHS' });
    expect((await platformDashboard()).attention).toContainEqual({ school: { id: 'sch-2', name: 'Sample JHS' }, reasons: ['NO_COMBINED_ADMIN'] });
    await expect(patchSchool('sch-1', { school_type: 'JHS' })).rejects.toMatchObject({ status: 409, details: [{ field: 'school_type' }] });
    const { id } = await addSchool(newSchool('EMPTY1'));
    await patchSchool(id, { school_type: 'JHS' });
    expect((await schoolDetail(id)).school_type).toBe('JHS');
  });

  it('block sign-in for everyone while suspended, and restore it', async () => {
    as('usr-11');
    await setSchoolStatus('sch-3', 'SUSPENDED');
    await expect(login('admin@shs.edu.gh', 'sample-password')).rejects.toMatchObject({ code: 'ACCOUNT_INACTIVE' });
    as('usr-11');
    await setSchoolStatus('sch-3', 'ACTIVE');
    await login('admin@shs.edu.gh', 'sample-password');
    expect((await me()).id).toBe('usr-8');
  });
});

describe('school admins (§10.19)', () => {
  it('sign in once with the temporary password, then with their own', async () => {
    as('usr-11');
    const { admin, account } = await addAdmin('sch-5', person('esi@lakeview.example'));
    expect(admin).toMatchObject({ display_name: 'Esi Tawiah', status: 'ACTIVE', must_change_password: true });
    expect(admin).not.toHaveProperty('password');
    await login(account.username, account.temporary_password);
    expect(await me()).toMatchObject({ role: 'SCHOOL_ADMIN', must_change_password: true, administrative_scope: 'BOTH', school: { id: 'sch-5' }, academic_context: { academic_year: null, terms: [] } });
    await changePassword({ current_password: account.temporary_password, new_password: 'my own words' });

    as('usr-11');
    const again = await resetAdminPassword(admin.id);
    await expect(login(account.username, 'my own words')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    as('usr-11');
    await setAdminStatus(admin.id, 'INACTIVE'); // the last one: allowed, and shown on the dashboard
    expect((await platformDashboard()).attention.find((a) => a.school.id === 'sch-5')?.reasons).toContain('NO_ACTIVE_ADMIN');
    await expect(resetAdminPassword(admin.id)).rejects.toMatchObject({ status: 409 });
    await expect(login(again.username, again.temporary_password)).rejects.toMatchObject({ code: 'ACCOUNT_INACTIVE' });
  });

  it('have an email nobody else uses, and a scope the school has', async () => {
    as('usr-11');
    for (const email of ['admin@jhs.edu.gh', 'teacher@akuclass.edu.gh']) await expect(addAdmin('sch-1', person(email))).rejects.toMatchObject({ status: 409, details: [{ field: 'email' }] });
    await expect(addAdmin('sch-4', person('a@example.com', 'BOTH'))).rejects.toMatchObject({ status: 422, details: [{ field: 'administrative_scope' }] });
    await expect(addAdmin('sch-3', person('a@example.com', 'JHS'))).rejects.toMatchObject({ status: 422 });
    await patchAdmin('usr-5', { administrative_scope: 'BOTH' });
    as('usr-5');
    expect((await me()).administrative_scope).toBe('BOTH');
  });
});

describe('the audit log (§10.20)', () => {
  it('records what a Super Admin does, refusals too, without any value', async () => {
    as('usr-11');
    await patchSchool('sch-1', { phone: '+233322999888' });
    await expect(patchSchool('sch-1', { code: 'NOPE99' })).rejects.toBeTruthy();
    const { data } = await queryAuditLog(all);
    expect(data[0]).toMatchObject({ action: 'school.update', outcome: 'REFUSED', error_code: 'CONFLICT', fields: ['code'], school: { id: 'sch-1' }, actor: { id: 'usr-11', role: 'SUPER_ADMIN' } });
    expect(data[1]).toMatchObject({ action: 'school.update', outcome: 'SUCCESS', fields: ['phone'] });
    expect(JSON.stringify(data)).not.toMatch(/322999888|NOPE99/);
  });
  it('can be narrowed by school, person, result, reference and date', async () => {
    as('usr-11');
    const { data } = await queryAuditLog(all);
    const one = data.find((e) => e.actor?.id === 'usr-7')!;
    expect((await queryAuditLog({ ...all, request_id: one.request_id })).data).toEqual([one]);
    expect((await queryAuditLog({ ...all, school_id: 'sch-2' })).data.every((e) => e.school?.id === 'sch-2')).toBe(true);
    expect((await queryAuditLog({ ...all, actor_user_id: 'usr-7', outcome: 'FAILED' })).data.every((e) => e.actor?.id === 'usr-7' && e.outcome === 'FAILED')).toBe(true);
    const day = one.created_at.slice(0, 10);
    const thatDay = (await queryAuditLog({ ...all, from: day, to: day })).data;
    expect(thatDay).toContainEqual(one);
    expect(thatDay.every((e) => e.created_at.startsWith(day))).toBe(true);
  });
});

describe('a new school (§9.27)', () => {
  it('has no grading settings, and takes no results until it saves them', async () => {
    as('usr-11');
    const { id } = await addSchool(newSchool('GRADE1'));
    const { admin } = await addAdmin(id, person('grade@example.com'));
    as(`acc-${admin.id}`);
    expect(await readGrading()).toBeNull();
    // It starts with nothing of another school.
    expect([(await queryStudents(all)).data, (await queryTeachers(all)).data, (await queryClasses(all)).data, await academicYears()]).toEqual([[], [], [], []]);
    expect((await me()).academic_context).toEqual({ academic_year: null, terms: [] });

    const year = await addYear({ name: '2026/2027', start_date: '2026-09-01', end_date: '2027-07-31' });
    await openYear(year.id);
    const term = await addTerm(year.id, { division: 'JHS', sequence: 1, name: 'Term 1', start_date: '2026-09-08', end_date: '2026-12-17' });
    await openTerm(term.id);
    expect((await me()).academic_context?.terms).toEqual([{ id: term.id, name: 'Term 1', division: 'JHS' }]);
    const cls = await addClass({ name: 'JHS 1A', level: 'JHS 1', section: 'A' }); // the name is free in this school
    await addClassSubject(cls.id, 'mathematics');
    const { student: { id: student } } = await registerStudent({ ...pupil('GR-1'), enrollment: { class_id: cls.id, academic_year_id: year.id } });
    const ctx = { academic_year_id: year.id, term_id: term.id, class_id: cls.id, subject_id: 'mathematics' };
    expect((await queryResults({ ...ctx, ...all })).data).toMatchObject([{ student_id: student, result_id: null }]);
    const save = () => saveResult(ctx, student, { class_score: 10, exam_score: 10, remark: null });
    await expect(save()).rejects.toMatchObject({ status: 409 });
    await writeGrading(gradingNow());
    expect((await save()).class_score).toBe(10);
    as('usr-1');
    expect((await queryClasses({ ...all, search: cls.name })).data.map((c) => c.id)).not.toContain(cls.id);
  });
});
