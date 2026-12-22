import { configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthProvider';
import { AppRoutes } from '../../routes';

// The whole app on the sample backend, signed in as the class teacher of JHS 1A, who teaches Mathematics there and in JHS 1D.
vi.mock('../../services/apiClient', async (original) => ({ ...(await original<object>()), USE_FIXTURES: true }));
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><AuthProvider><AppRoutes /></AuthProvider></MemoryRouter>);
const options = (label: string) => [...screen.getByLabelText<HTMLSelectElement>(label).options].map((o) => o.text);
beforeEach(() => as('usr-3'));

describe('a teacher', () => {
  it('has their own menu, without the lists that belong to admins', async () => {
    open('/app/classes');
    const menu = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(menu).getAllByRole('link').map((a) => a.textContent?.replace(/^[a-z_]+/, ''))).toEqual(
      ['Dashboard', 'My Classes', 'Assignments', 'Attendance', 'Results', 'My Timetable', 'Announcements', 'Notifications', 'Settings']);
    expect(screen.queryByLabelText('Find a student')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['JHS 1A', 'JHS 1D']);
    expect(screen.getAllByText('Class teacher')).toHaveLength(1);
  });

  it('starts from what is left to do today', async () => {
    open('/app/dashboard');
    const register = await screen.findByRole('link', { name: /^(Take roll call|View)$/ });
    expect(register.getAttribute('href')).toContain('/app/attendance?class_id=jhs-1a');
    expect(screen.getByRole('heading', { name: 'Work to Mark' })).toBeTruthy();
    expect(screen.getByText('· JHS 1D · Term 1')).toBeTruthy();
  });

  it('reads their own class in full, but changes nothing in it', async () => {
    open('/app/classes/jhs-1a');
    expect((await screen.findAllByRole('link', { name: 'View Profile' })).length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Attendance' })).toBeTruthy();
    for (const name of [/Edit Class/, /Export Roster/, /Add Student/, /Assign Subject/, /More actions/, /^Change/]) expect(screen.queryByRole('button', { name })).toBeNull();
    await userEvent.click(screen.getAllByRole('link', { name: 'View Profile' })[0]);
    expect(await screen.findByText('Primary Guardian')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Edit Student/ })).toBeNull();
  });

  it('sees only the roll of a class where they teach a subject', async () => {
    open('/app/classes/jhs-1d');
    await screen.findByRole('columnheader', { name: 'Admission No.' });
    expect(screen.queryByRole('columnheader', { name: 'Attendance' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'View Profile' })).toBeNull();
    expect(screen.queryByText('Attendance Summary')).toBeNull();
  });

  it('opens a taught student at the address without private details', async () => {
    const { queryRoster } = await import('../../services/fixtures/classes');
    const { data } = await queryRoster('jhs-1d', { page: 1, page_size: 1 });
    open(`/app/students/${data[0].id}`);
    expect(await screen.findByText(/shown only to the class teacher/)).toBeTruthy();
    expect(screen.queryByText('Primary Guardian')).toBeNull();
  });

  it('is offered only their own class for the register', async () => {
    open('/app/attendance');
    await waitFor(() => expect(options('Class')).toHaveLength(1));
    expect(options('Class')[0]).toContain('JHS 1A');
    await screen.findAllByRole('button', { name: /Take Roll Call/ });
  });

  it('enters results for their subject, reads the others, and cannot publish', async () => {
    open('/app/results?class_id=jhs-1a&subject_id=mathematics');
    expect((await screen.findAllByRole('button', { name: /^(Edit|Enter) result for/ })).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Publish to Portal/ })).toBeNull();
    expect(options('Academic Year')).toEqual(['2026/2027']);
    const other = options('Subject & Teacher').find((o) => !o.startsWith('Mathematics'))!;
    await userEvent.selectOptions(screen.getByLabelText('Subject & Teacher'), other);
    expect(await screen.findByText(/teacher enters them/)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: /^(Edit|Enter) result for/ })).toBeNull());
    await userEvent.selectOptions(screen.getByLabelText('Class'), 'jhs-1d');
    await waitFor(() => expect(options('Subject & Teacher').every((o) => o.startsWith('Mathematics'))).toBe(true));
  });

  it('sets work only for the subjects they teach', async () => {
    open('/app/assignments');
    await userEvent.click(await screen.findByRole('button', { name: /Create Assignment/ }));
    const dialog = within(screen.getByRole('dialog', { hidden: true }));
    const pick = (label: string) => dialog.getByLabelText<HTMLSelectElement>(label);
    await waitFor(() => expect([...pick('Class').options].map((o) => o.value)).toEqual(['', 'jhs-1a', 'jhs-1d']));
    await userEvent.selectOptions(pick('Class'), 'jhs-1a');
    expect([...pick('Subject').options].map((o) => o.text)).toEqual(['Select a subject', 'Mathematics']);
    expect(screen.queryByRole('button', { name: /Export/ })).toBeNull();
  });

  it('can read, but not mark or change, work whose subject went to someone else', async () => {
    const { queryAssignments } = await import('../../services/fixtures/assignments');
    const { setSubjectTeacher, subjectsOfClass } = await import('../../services/fixtures/teachers');
    const work = (await queryAssignments({ page: 1, page_size: 100, status: 'PUBLISHED' })).data[0];
    const link = subjectsOfClass(work.class.id).find((s) => s.teacher?.id === 't-1')!;
    const change = async (to: string) => { as('usr-1'); await setSubjectTeacher(link.id, to); as('usr-3'); };
    const view = open(`/app/assignments/${work.id}`);
    expect((await screen.findAllByRole('button', { name: /^(Grade|Review)$/ })).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Edit Assignment/ })).toBeTruthy();
    view.unmount();
    await change('t-2');
    open(`/app/assignments/${work.id}`);
    expect(await screen.findByText(/Another teacher now takes this subject/)).toBeTruthy();
    expect(await screen.findByRole('columnheader', { name: 'Feedback' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^(Grade|Review)$|Edit Assignment|Close Submissions/ })).toBeNull();
    await change('t-1');
  });

  it('reads notices, and writes only to their classes', async () => {
    open('/app/announcements');
    await screen.findAllByRole('button', { name: /^View / });
    expect(screen.queryByRole('button', { name: /Archive|Edit/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Create Announcement' }));
    const dialog = within(screen.getByRole('dialog', { hidden: true }));
    expect(dialog.queryAllByRole('checkbox', { hidden: true })).toHaveLength(0);
    expect([...dialog.getByLabelText<HTMLSelectElement>('Add a class').options].map((o) => o.text)).toEqual(['Add a class…', 'JHS 1A', 'JHS 1D']);
    await userEvent.type(dialog.getByLabelText('Title'), 'Bring your textbook');
    await userEvent.type(dialog.getByLabelText('Message'), 'Tomorrow');
    await userEvent.selectOptions(dialog.getByLabelText('Add a class'), 'jhs-1a');
    await userEvent.click(dialog.getByRole('button', { name: 'Publish Now', hidden: true }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Written by me' }).getAttribute('aria-pressed')).toBe('true'));
    expect(await screen.findByRole('button', { name: 'View Bring your textbook' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: /Archive$/ })).toBeTruthy();
  });

  it('reads their week and a class’s week, without editing', async () => {
    open('/app/timetable');
    await screen.findByRole('table');
    expect(screen.getAllByText('JHS 1D').length).toBeGreaterThan(1); // the choice, and lessons
    await userEvent.selectOptions(screen.getByLabelText('Timetable'), 'JHS 1D');
    await waitFor(() => expect(screen.getAllByText('Mrs. Adwoa Boateng').length).toBeGreaterThan(1));
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
  });

  it('reads the school settings without changing them', async () => {
    open('/app/settings');
    expect(await screen.findByText('Only a school admin can change these settings.')).toBeTruthy();
    expect(await screen.findByText('Only a school admin can change the school day.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save grading' })).toBeNull();
  });
});

it.each([['/app/dashboard', 'No classes yet'], ['/app/classes', 'No classes yet'], ['/app/timetable', 'No classes yet'], ['/app/attendance', 'You are not a class teacher'], ['/app/results', 'No classes found'], ['/app/assignments', 'No assignments yet']])(
  'a teacher without classes gets a clear message on %s', async (path, message) => {
    const { me, changePassword } = await import('../../services/fixtures/auth');
    as('usr-9');
    if ((await me()).must_change_password) await changePassword({ current_password: 'sample-password', new_password: 'another-password' });
    open(path);
    expect(await screen.findByText(message)).toBeTruthy();
  });
