import { configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthProvider';
import { AppRoutes } from '../../routes';
import { getUnreadCount } from '../../services/notificationService';

// The whole app on the sample backend.
vi.mock('../../services/apiClient', async (original) => ({ ...(await original<object>()), USE_FIXTURES: true }));
vi.mock('../../services/notificationService', async (original) => ({ ...(await original<object>()), getUnreadCount: vi.fn(() => Promise.resolve(0)) }));
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><AuthProvider><AppRoutes /></AuthProvider></MemoryRouter>);
const dialog = () => within(screen.getByRole('dialog', { hidden: true }));
const press = (name: string | RegExp) => userEvent.click(dialog().getByRole('button', { name, hidden: true }));
beforeEach(() => { as('usr-11'); vi.mocked(getUnreadCount).mockClear(); });

describe('a Super Admin', () => {
  it('lands on their own dashboard, with their own menu and no school data', async () => {
    open('/app/students');
    expect(await screen.findByRole('heading', { name: 'Needs Attention' })).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/platform/dashboard', '/platform/schools', '/platform/audit-log', '/platform/settings']);
    expect(screen.queryByLabelText('Find a student')).toBeNull();
    expect(screen.queryByRole('link', { name: /Notifications/ })).toBeNull();
    expect(getUnreadCount).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Open Lakeview School' })).toBeTruthy();
    expect(await screen.findByRole('columnheader', { name: 'Action' })).toBeTruthy();
  });

  it('adds a school, then its first admin, and sees the password once', async () => {
    open('/platform/schools?new=1');
    await userEvent.type(await screen.findByLabelText(/School Name/), 'Riverside School');
    await userEvent.type(screen.getByLabelText(/School Code/), 'a');
    await press('Save School');
    expect(screen.getByText('Use 3 to 10 letters and digits, without spaces.')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText(/School Code/));
    await userEvent.type(screen.getByLabelText(/School Code/), 'akc0482');
    await press('Save School');
    expect(await screen.findByText('Another school already uses this code.')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText(/School Code/));
    await userEvent.type(screen.getByLabelText(/School Code/), 'rvs01');
    await press('Save School');

    expect(await screen.findByRole('heading', { name: 'Riverside School' })).toBeTruthy();
    expect(await screen.findByText(/No active admin/)).toBeTruthy();
    await userEvent.click(await screen.findByRole('button', { name: /Add Admin/ }));
    expect(dialog().getByLabelText<HTMLSelectElement>(/Manages/).value).toBe('BOTH');
    await userEvent.type(dialog().getByLabelText(/First Name/), 'Kojo');
    await userEvent.type(dialog().getByLabelText(/Last Name/), 'Annan');
    await userEvent.type(dialog().getByLabelText(/Email Address/), 'kojo@riverside.example');
    await press('Save Admin');
    expect(await screen.findByText('This password is shown only once.')).toBeTruthy();
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    await press('Done');
    expect(screen.getByText('This password is shown only once.')).toBeTruthy(); // asked first
    await press('Done');
    expect(screen.queryByText('This password is shown only once.')).toBeNull();
    expect(await screen.findByText('kojo@riverside.example')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/No active admin/)).toBeNull());
  });

  it('cannot change the code of a school with students, and is told why a division stays', async () => {
    open('/platform/schools/sch-1');
    await userEvent.click(await screen.findByRole('button', { name: /Edit School/ }));
    expect(screen.getByLabelText<HTMLInputElement>(/School Code/).disabled).toBe(true);
    await userEvent.selectOptions(screen.getByLabelText(/Divisions/), 'JHS');
    await press('Save Changes');
    expect(await screen.findByText(/SHS cannot be removed/)).toBeTruthy();
  });

  it('suspends a school and opens it again', async () => {
    open('/platform/schools/sch-3');
    await userEvent.click(await screen.findByRole('button', { name: /Suspend/ }));
    await press('Suspend School');
    expect(await screen.findByText(/This school is suspended/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Make Active/ }));
    await press('Make Active');
    await waitFor(() => expect(screen.queryByText(/This school is suspended/)).toBeNull());
  });

  it('is warned at once when nobody manages both divisions any more', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    open('/platform/schools/sch-5');
    await userEvent.click(await screen.findByRole('button', { name: /Add Admin/ }));
    await userEvent.type(dialog().getByLabelText(/First Name/), 'Esi');
    await userEvent.type(dialog().getByLabelText(/Last Name/), 'Addo');
    await userEvent.type(dialog().getByLabelText(/Email Address/), 'esi.addo@example.com');
    await press('Save Admin');
    await screen.findByText('School admin added');
    await press('Done');
    await waitFor(() => expect(screen.queryByText(/No active admin/)).toBeNull());
    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Esi Addo' }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Edit admin/ }));
    await userEvent.selectOptions(dialog().getByLabelText(/Manages/), 'JHS');
    await press('Save Changes');
    expect(await screen.findByText(/No admin manages both JHS and SHS/)).toBeTruthy();
  });

  it('is warned before disabling the last admin', async () => {
    open('/platform/schools/sch-2');
    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Abena Badu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Make inactive/ }));
    expect(dialog().getByText(/last active admin/)).toBeTruthy();
    await press('Make Inactive');
    expect(await screen.findByText(/No active admin/)).toBeTruthy();
  });

  it('reads the audit log of one school, and clears the filter', async () => {
    open('/platform/audit-log?school_id=sch-2');
    const table = await screen.findByRole('table');
    expect(within(table).getAllByText('Sample JHS').length).toBeGreaterThan(0);
    expect(within(table).queryByText('Sample SHS')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));
    await waitFor(() => expect(within(screen.getByRole('table')).getAllByText('Sample SHS').length).toBeGreaterThan(0));
  });

  it('gets a clear message for a school that does not exist', async () => {
    open('/platform/schools/none');
    expect(await screen.findByText('School not found')).toBeTruthy();
  });

  it('has their own account settings, without a school', async () => {
    open('/platform/settings');
    expect(await screen.findByText(/changed only on the AkuClass server/)).toBeTruthy();
    expect(screen.queryByText('Grading')).toBeNull();
  });
});

it.each([['usr-1', 'Quick Actions'], ['usr-3', 'Today’s Lessons']])('sends %s from the platform to their own dashboard', async (id, text) => {
  as(id);
  open('/platform/schools');
  expect(await screen.findByText(text)).toBeTruthy();
});

describe('a new school without grading settings', () => {
  it('gets an empty form, and results wait for it', async () => {
    const { addAdmin } = await import('../../services/fixtures/schools');
    const { changePassword } = await import('../../services/fixtures/auth');
    const { admin, account } = await addAdmin('sch-5', { first_name: 'Esi', other_names: null, last_name: 'Tawiah', email: 'esi@lakeview.example', administrative_scope: 'BOTH' });
    as(`acc-${admin.id}`);
    await changePassword({ current_password: account.temporary_password, new_password: 'my own words' });
    const view = open('/app/settings');
    expect(await screen.findByText(/no grading settings yet/)).toBeTruthy();
    expect(screen.getAllByLabelText<HTMLInputElement>('Weight (%)').every((i) => i.value === '')).toBe(true);
    view.unmount();
    open('/app/results');
    expect(await screen.findByRole('link', { name: 'Open grading settings' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: /^(Edit|Enter) result for/ })).toBeNull());
  });
});
