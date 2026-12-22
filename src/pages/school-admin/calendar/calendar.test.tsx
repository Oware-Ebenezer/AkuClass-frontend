import { configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../context/AuthProvider';
import { AppRoutes } from '../../../routes';

// The whole app on the sample backend. The tests of a year change run in order.
vi.mock('../../../services/apiClient', async (original) => ({ ...(await original<object>()), USE_FIXTURES: true }));
configure({ asyncUtilTimeout: 8000 });
vi.setConfig({ testTimeout: 40_000 });

const as = (id: string) => localStorage.setItem('akuclass.dev-session', id);
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><AuthProvider><AppRoutes /></AuthProvider></MemoryRouter>);
const dialog = () => within(screen.getByRole('dialog', { hidden: true }));
const press = (name: string | RegExp) => userEvent.click(dialog().getByRole('button', { name, hidden: true }));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull());
const type = (label: RegExp, value: string) => fireEvent.change(dialog().getByLabelText(label), { target: { value } });
beforeEach(() => as('usr-1'));

describe('results of a closed term', () => {
  it('are corrected one by one, with a reason that stays readable', async () => {
    open('/app/results?class_id=jhs-1a');
    await screen.findByRole('option', { name: '2025/2026' });
    await userEvent.selectOptions(screen.getByLabelText(/Academic Year/i), '2025/2026');
    const [correct] = await screen.findAllByRole('button', { name: /^Correct result/ });
    await userEvent.click(correct);
    await press(/^Save/);
    expect(dialog().getByText('Nothing has changed yet.')).toBeTruthy();
    type(/Class score/i, '33');
    await press(/^Save/);
    expect(dialog().getByText('Give the reason for this correction.')).toBeTruthy();
    type(/Reason/, 'Script marked again');
    await press(/^Save/);
    await closed();
    await userEvent.click(await screen.findByRole('button', { name: /^Corrections of/ }));
    expect(await screen.findByText('“Script marked again”')).toBeTruthy();
  });
});

describe('who changes the calendar', () => {
  it('is not a teacher', async () => {
    as('usr-3');
    open('/app/calendar');
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Academic Calendar' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Academic Calendar' })).toBeNull();
  });
  it('is a head for the terms of one division only', async () => {
    as('usr-5');
    open('/app/calendar?new=1');
    expect(await screen.findByRole('button', { name: 'Close JHS Term 1' })).toBeTruthy();
    expect(screen.queryByText('Semester 1')).toBeNull();
    for (const name of [/Add Academic Year/, 'Close Year', 'Open Year']) expect(screen.queryByRole('button', { name })).toBeNull();
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  });
});

describe('a year change', () => {
  it('asks before new dates leave out registers', async () => {
    open('/app/calendar');
    await userEvent.click(await screen.findByRole('button', { name: 'More actions for JHS Term 1' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Edit/ }));
    type(/Last Day/, '2026-10-01');
    await press('Save');
    expect(await screen.findByRole('button', { name: 'Save Anyway', hidden: true })).toBeTruthy();
    type(/Last Day/, '2026-12-16');
    await press('Save');
    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true }) === null || screen.queryByRole('button', { name: 'Save Anyway', hidden: true })).toBeTruthy());
    if (screen.queryByRole('dialog', { hidden: true })) await press('Save Anyway');
    await closed();
    expect(await screen.findByText(/16 Dec 2026|Dec 16, 2026/)).toBeTruthy();
  });

  it('adds the next year and prepares one class', async () => {
    open('/app/calendar?new=1');
    expect((await screen.findByLabelText<HTMLInputElement>(/^Name/)).value).toBe('2027/2028');
    type(/First Day/, '2027-09-01'); type(/Last Day/, '2028-07-31');
    await press('Save');
    await closed();
    await userEvent.click(await screen.findByRole('link', { name: 'Students and Teachers of 2027/2028' }));
    expect(await screen.findByRole('heading', { name: 'Prepare 2027/2028' })).toBeTruthy();

    await userEvent.click(await screen.findByRole('button', { name: 'Students of JHS 1A' }));
    const outcomes = await screen.findAllByLabelText<HTMLSelectElement>(/^Outcome of/);
    const next = screen.getAllByLabelText<HTMLSelectElement>(/^Next class of/);
    expect(outcomes[0].value).toBe('PROMOTED');
    expect(next[0].selectedOptions[0].textContent).toBe('JHS 2A');
    await userEvent.selectOptions(outcomes[0], 'REPEATED');
    expect(screen.getAllByLabelText<HTMLSelectElement>(/^Next class of/)[0].selectedOptions[0].textContent).toBe('JHS 1A');
    await userEvent.selectOptions(screen.getAllByLabelText(/^Next class of/)[1], '');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Class' }));
    expect(screen.getByText('Choose the next class of 1 student.')).toBeTruthy();
    await userEvent.selectOptions(screen.getAllByLabelText(/^Next class of/)[1], 'JHS 2B');
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Class' }));
    expect(await screen.findByRole('heading', { name: 'Prepare 2027/2028' })).toBeTruthy();
    const row = async () => within((await screen.findByRole('button', { name: 'Teachers of JHS 1A' })).closest('tr')!);
    await waitFor(async () => expect((await row()).getByText(/(\d+) of \1 decided/)).toBeTruthy());

    await userEvent.click(await screen.findByRole('button', { name: 'Teachers of JHS 1A' }));
    expect((await screen.findAllByText('Same as last year')).length).toBeGreaterThan(1);
    await userEvent.selectOptions(screen.getByLabelText('Class teacher'), '');
    expect(screen.getAllByText('Needs a teacher', { selector: 'span' }).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Teachers' }));
    await waitFor(async () => expect((await row()).getByText('Confirmed')).toBeTruthy());
  });

  it('closes a term after showing what is unfinished', async () => {
    open('/app/calendar');
    await userEvent.click(await screen.findByRole('button', { name: 'Close JHS Term 1' }));
    expect(await screen.findByText('Not yet published to students')).toBeTruthy();
    await press('Close Term'); await closed();
  });

  it('leaves the registers of the closed term open to the class teacher for corrections', async () => {
    as('usr-3');
    open('/app/attendance?class_id=jhs-1a');
    fireEvent.change((await screen.findAllByLabelText(/Date/))[0], { target: { value: '2026-10-05' } });
    expect((await screen.findAllByRole('button', { name: /^Edit/ })).length).toBeGreaterThan(0); // the class teacher still corrects
    expect(screen.queryByRole('button', { name: /Take Roll Call/ })).toBeNull();
  });

  it('closes the year, opens the next one, and follows it everywhere', async () => {
    open('/app/calendar');
    await userEvent.click(await screen.findByRole('button', { name: 'Close Year' }));
    await press('Close Year');
    expect(await screen.findByText('Close SHS Semester 1 first.')).toBeTruthy();
    await press('Cancel');
    await userEvent.click(await screen.findByRole('button', { name: 'Close SHS Semester 1' }));
    await press('Close Term'); await closed();
    await userEvent.click(await screen.findByRole('button', { name: 'Close Year' }));
    await press('Close Year'); await closed();
    await userEvent.click(await screen.findByRole('button', { name: 'Open Year' }));
    expect(await screen.findByText(/have no decision yet/)).toBeTruthy();
    await press('Open Year'); await closed();
    await waitFor(() => expect(screen.getAllByText(/2027\/2028/).length).toBeGreaterThan(1)); // the header follows

    await userEvent.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(await screen.findByRole('heading', { name: 'Start the Next Period' })).toBeTruthy();
  });

  it('shows last year on the roll, and places a student without a class', async () => {
    open('/app/classes/jhs-1a');
    expect(await screen.findByText('Repeated')).toBeTruthy();
    screen.getByRole('columnheader', { name: 'Last Year' });
    await userEvent.click(screen.getByRole('link', { name: 'Students' }));
    await userEvent.click((await screen.findAllByRole('button', { name: /^(More )?[Aa]ctions/ }))[0]);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Place in a class' }));
    await waitFor(() => expect(dialog().getByLabelText<HTMLSelectElement>(/^Class in 2027/).disabled).toBe(false));
    await press('Place Student');
    expect(dialog().getByText('Choose a class.')).toBeTruthy();
    await userEvent.selectOptions(dialog().getByLabelText(/^Class in 2027/), 'JHS 1B');
    type(/First Day/, '2027-09-10');
    await press('Place Student');
    await closed();
    expect((await screen.findAllByText('JHS 1B')).length).toBeGreaterThan(0);
  });
});

it('guides a new school from nothing', async () => {
  const { addSchool, addAdmin } = await import('../../../services/fixtures/schools');
  as('usr-11');
  const { id } = await addSchool({ name: 'Fresh School', code: 'FRESH1', school_type: 'JHS', address: null, phone: null, email: null });
  const { admin } = await addAdmin(id, { first_name: 'Esi', other_names: null, last_name: 'Tawiah', email: 'fresh@example.com', administrative_scope: 'JHS' });
  as(`acc-${admin.id}`);
  const { updateAccount } = await import('../../../services/fixtures/auth');
  // The first password change is tested with the sign-in screens.
  updateAccount(admin.id, { must_change_password: false } as never);
  open('/app/dashboard');
  expect(await screen.findByRole('heading', { name: 'Set Up Your School' })).toBeTruthy();
  await userEvent.click(screen.getByRole('link', { name: 'Add Academic Year' }));
  await screen.findByRole('dialog', { hidden: true });
  type(/^Name/, '2026/2027'); type(/First Day/, '2026-09-01'); type(/Last Day/, '2027-07-31');
  await press('Save'); await closed();
  await userEvent.click(await screen.findByRole('button', { name: 'Open Year' }));
  await press('Open Year'); await closed();
  await userEvent.click(await screen.findByRole('button', { name: /Add Term/ }));
  expect(dialog().getByLabelText<HTMLInputElement>(/^Name/).value).toBe('Term 1');
  type(/First Day/, '2026-09-08'); type(/Last Day/, '2026-12-17');
  await press('Save'); await closed();
  await userEvent.click(await screen.findByRole('button', { name: 'Open JHS Term 1' }));
  expect(await screen.findByText('There are no classes yet.')).toBeTruthy();
  await press('Open Term'); await closed();
  await userEvent.click(screen.getByRole('link', { name: 'Dashboard' }));
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Set Up Your School' })).toBeNull());
});
