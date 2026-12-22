import { afterEach, describe, expect, it } from 'vitest';
import { changePassword, forgotPassword, login, me, resetLinkFor, resetPassword as useLink } from './auth';
import { registerStudent, resetPassword as resetStudent, setStudentStatus } from './students';
import { addTeacher, patchTeacher, resetPassword as resetTeacher, setTeacherStatus } from './teachers';

// The whole path from an admin giving out sign-in details to the person's own password (contract §6.9, §6.11).
const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const BOTH = 'usr-1', JHS_HEAD = 'usr-5';
afterEach(() => localStorage.clear());
const tokenOf = (link: string | null) => new URLSearchParams(link!.split('#')[1]).get('token')!;
const student = (n: string, email: string | null) => registerStudent({
  first_name: 'Yaa', other_names: null, last_name: 'Link', date_of_birth: '2013-01-01', gender: 'FEMALE', admission_number: n, admission_date: '2026-09-15',
  email, phone: null, address: null, photo_file_id: null, guardian_name: 'Kofi', guardian_relationship: null, guardian_phone: '+233201234567', guardian_email: null, guardian_address: null,
  enrollment: { class_id: 'jhs-1a', academic_year_id: 'ay-2026-2027' },
});
const teacher = (n: string) => addTeacher({ first_name: 'Esi', other_names: null, last_name: 'Link', email: `${n}@example.com`, phone: '+233241234567', staff_number: n });

describe('temporary passwords', () => {
  it('a new student signs in, must change it, and a reset replaces the password they chose', async () => {
    as(BOTH);
    const { student: s, account } = await student('P-1', null);
    await login(account.username, account.temporary_password);
    expect(await me()).toMatchObject({ role: 'STUDENT', display_name: 'Yaa Link', must_change_password: true });
    await changePassword({ current_password: account.temporary_password, new_password: 'my own words' });
    expect((await me()).must_change_password).toBe(false);

    as(BOTH);
    const again = await resetStudent(s.id);
    await expect(login(account.username, 'my own words')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await login(again.username, again.temporary_password);
    expect((await me()).must_change_password).toBe(true);
    as(BOTH);
    await setStudentStatus(s.id, 'INACTIVE');
    await expect(login(again.username, again.temporary_password)).rejects.toMatchObject({ code: 'ACCOUNT_INACTIVE' });
  });

  it('a teacher signs in with their email, also after it changes, and can be reset', async () => {
    as(BOTH);
    const { teacher: t, account } = await teacher('p-2');
    await login(account.username, account.temporary_password);
    expect(await me()).toMatchObject({ role: 'TEACHER', must_change_password: true });
    as(BOTH);
    await patchTeacher(t.id, { email: 'p-2-new@example.com' });
    const reset = await resetTeacher(t.id);
    expect(reset.username).toBe('p-2-new@example.com');
    await login(reset.username, reset.temporary_password);
    as(BOTH);
    await setTeacherStatus(t.id, 'SUSPENDED');
    await expect(resetTeacher(t.id)).rejects.toMatchObject({ status: 409 });
  });

  it('one division’s head cannot reset someone outside it', async () => {
    as(JHS_HEAD);
    await expect(resetTeacher('nobody')).rejects.toMatchObject({ status: 404 });
  });
});

describe('reset links', () => {
  it('work once, and only the newest one', async () => {
    as(BOTH);
    const { account } = await teacher('p-3');
    const old = tokenOf(resetLinkFor(account.username));
    const token = tokenOf(resetLinkFor(account.username));
    await expect(useLink({ token: old, new_password: 'long enough' })).rejects.toMatchObject({ code: 'RESET_LINK_INVALID' });
    await expect(useLink({ token, new_password: 'short' })).rejects.toMatchObject({ details: [expect.objectContaining({ field: 'new_password' })] });
    await useLink({ token, new_password: 'long enough' });
    await expect(useLink({ token, new_password: 'long enough' })).rejects.toMatchObject({ code: 'RESET_LINK_INVALID' });
    await login(account.username, 'long enough');
    expect((await me()).must_change_password).toBe(false);
  });

  it('are not sent to unknown or inactive accounts, or to a student without an email', async () => {
    as(BOTH);
    const { account } = await student('P-4', null);
    expect(resetLinkFor(account.username)).toBeNull();
    expect(resetLinkFor('nobody@example.com')).toBeNull();
    expect(resetLinkFor('inactive@akuclass.edu.gh')).toBeNull();
    await expect(forgotPassword('nobody@example.com')).resolves.toBeUndefined();
  });
});
