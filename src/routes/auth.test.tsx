import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthProvider';
import { useAuth } from '../context/auth';
import { useSession } from '../context/session';
import { forgetToken } from '../services/apiClient';
import { AppRoutes } from './index';

// Stand-ins for the real shell and home screen: these tests are about who gets in.
vi.mock('../layouts/SchoolAdminLayout', async () => {
  const { Outlet } = await import('react-router-dom');
  return { default: function Shell() {
    const { signOut } = useAuth();
    return <><p>Admin area: {useSession().user.displayName}</p><button onClick={() => void signOut()}>Sign out</button><Outlet /></>;
  } };
});
vi.mock('../pages/school-admin/DashboardPage', () => ({ default: () => <p>Dashboard</p> }));
vi.mock('../pages/school-admin/students/StudentsPage', () => ({ default: () => <p>Student records</p> }));
vi.mock('../pages/platform/PlatformDashboardPage', () => ({ default: () => <p>Platform dashboard</p> }));
vi.mock('../pages/teacher/TeacherDashboardPage', () => ({ default: () => <p>Teacher dashboard</p> }));

const user = {
  id: 'u1', display_name: 'Ama Mensah', role: 'SCHOOL_ADMIN', status: 'ACTIVE', must_change_password: false, administrative_scope: 'BOTH',
  school: { id: 's1', name: 'Test School', code: 'T1', school_type: 'JHS_SHS', logo_url: null }, academic_context: { academic_year: null, terms: [] },
};

// The fake server's state. `cookie` is whether the browser holds a valid refresh cookie.
let server: { cookie: boolean; offline: boolean; classesDown?: boolean; me: typeof user; login: () => Response };
const json = (status: number, body: unknown, headers?: HeadersInit) => new Response(JSON.stringify(body), { status, headers });
const error = (status: number, code: string, headers?: HeadersInit, details?: unknown) => json(status, { success: false, error: { code, message: code, details } }, headers);
const token = () => json(200, { success: true, data: { access_token: 't', token_type: 'bearer', expires_in: 900 } });

beforeEach(() => {
  server = { cookie: false, offline: false, me: { ...user }, login: () => { server.cookie = true; return token(); } };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    if (server.offline) throw new TypeError('offline');
    const path = url.replace('http://api.test/api/v1', '');
    if (path === '/auth/login') return server.login();
    if (path === '/auth/refresh') return server.cookie ? token() : error(401, 'SESSION_EXPIRED');
    if (path === '/auth/logout') { server.cookie = false; return new Response(null, { status: 204 }); }
    if (path === '/auth/me') return json(200, { success: true, data: server.me });
    if (path === '/me/classes') return server.classesDown ? error(500, 'INTERNAL_ERROR') : json(200, { success: true, data: [{ class: { id: 'c1', name: 'JHS 1A', division: 'JHS', student_count: 40 }, is_class_teacher: true, subjects: [] }] });
    if (path === '/auth/change-password') {
      if (JSON.parse(init.body as string).current_password !== 'temporary') return error(422, 'VALIDATION_ERROR', undefined, [{ field: 'current_password', code: 'INVALID', message: 'Wrong' }]);
      server.me = { ...server.me, must_change_password: false };
      return new Response(null, { status: 204 });
    }
    if (path === '/auth/forgot-password') return new Response(null, { status: 204 });
    if (path === '/auth/reset-password') return JSON.parse(init.body as string).token === 'good' ? new Response(null, { status: 204 }) : error(422, 'RESET_LINK_INVALID');
    throw new Error(`Unexpected request: ${path}`);
  }));
});
afterEach(() => { vi.unstubAllGlobals(); forgetToken(); });

const Where = () => { const l = useLocation(); return <><output data-testid="at">{l.pathname + l.search}</output><i data-testid="hash">{l.hash}</i></>; };
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><AuthProvider><AppRoutes /><Where /></AuthProvider></MemoryRouter>);
const at = () => screen.getByTestId('at').textContent;
async function submitSignIn(name = 'ama', password = 'pw') {
  await userEvent.type(await screen.findByLabelText('Email or username'), name);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('who gets in', () => {
  it.each(['/', '/app/students', '/app/settings', '/choose-password', '/nowhere'])('sends a signed-out visitor from %s to sign in', async (path) => {
    open(path);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    expect(at()).toBe('/login');
    expect(screen.queryByText(/Admin area/)).toBeNull();
  });

  it('restores the session after a reload', async () => {
    server.cookie = true;
    open('/app/students');
    expect(screen.queryByText(/Admin area/)).toBeNull(); // nothing shows before the server has answered
    expect(await screen.findByText('Student records')).toBeTruthy();
  });

  it('opens the teacher screens for a teacher, and sends them away from the admin ones', async () => {
    server.cookie = true;
    server.me = { ...user, role: 'TEACHER' };
    const view = open('/app/classes');
    expect(await screen.findByRole('heading', { name: 'My Classes' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'JHS 1A' })).toBeTruthy();
    view.unmount();
    for (const path of ['/app/students', '/app/teachers', '/app/teachers/t1', '/app/subjects']) {
      const v = open(path);
      expect(await screen.findByText('Teacher dashboard')).toBeTruthy();
      expect(at()).toBe('/app/dashboard');
      v.unmount();
    }
  });

  it('opens no screen until a teacher’s classes are known, and offers to try again', async () => {
    server.cookie = true;
    server.classesDown = true;
    server.me = { ...user, role: 'TEACHER' };
    open('/app/dashboard');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.queryByText('Teacher dashboard')).toBeNull();
    server.classesDown = false;
    await userEvent.click(retry);
    expect(await screen.findByText('Teacher dashboard')).toBeTruthy();
  });

  it('sends a Super Admin to their own screens, and nobody else there', async () => {
    server.cookie = true;
    server.me = { ...user, role: 'SUPER_ADMIN', ...({ school: null, administrative_scope: null, academic_context: null } as object) };
    const view = open('/app/students');
    expect(await screen.findByText('Platform dashboard')).toBeTruthy();
    expect(at()).toBe('/platform/dashboard');
    view.unmount();
    server.me = { ...user, role: 'STUDENT' };
    open('/platform/dashboard');
    expect(await screen.findByText('No screens for this account yet')).toBeTruthy();
  });

  it('keeps a student out of the staff screens', async () => {
    server.cookie = true;
    server.me = { ...user, role: 'STUDENT' };
    open('/app/students');
    expect(await screen.findByText('No screens for this account yet')).toBeTruthy();
    expect(screen.queryByText('Student records')).toBeNull();
  });

  it('does not treat a lost connection as signed out', async () => {
    server.cookie = true;
    server.offline = true;
    open('/app/students');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    server.offline = false;
    await userEvent.click(retry);
    expect(await screen.findByText('Student records')).toBeTruthy();
  });
});

describe('signing in', () => {
  it('returns to the screen that was asked for', async () => {
    open('/app/students?new=1');
    await submitSignIn();
    expect(await screen.findByText('Student records')).toBeTruthy();
    expect(at()).toBe('/app/students?new=1');
  });

  it('asks for both fields without calling the server', async () => {
    open('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your email or username.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();
    expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).endsWith('/auth/login'))).toBe(false);
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'The email, username or password is incorrect.'],
    [403, 'ACCOUNT_INACTIVE', 'This account is not active. Contact your school administrator.'],
    [429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Try again in a few minutes.'],
  ])('explains %s %s and clears the password', async (status, code, message) => {
    server.login = () => error(status, code);
    open('/login');
    await submitSignIn();
    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
  });

  it('blocks only the limited login name, for the time the server gave', async () => {
    server.login = () => error(429, 'TOO_MANY_ATTEMPTS', { 'Retry-After': '700' });
    open('/login');
    await submitSignIn();
    expect((await screen.findByRole('alert')).textContent).toBe('Too many attempts. Try again in 12 minutes.');
    const button = screen.getByRole('button', { name: 'Sign in' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Email or username'), '2');
    expect(button.disabled).toBe(false);
  });
});

describe('temporary password', () => {
  it('must be changed before any other screen opens', async () => {
    server.me = { ...user, must_change_password: true };
    open('/app/students');
    await submitSignIn();
    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeTruthy();

    const fill = async (label: string, value: string) => { const f = screen.getByLabelText(label); await userEvent.clear(f); await userEvent.type(f, value); };
    const save = () => userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await fill('Temporary password', 'mistyped');
    await fill('New password', 'short');
    await fill('Confirm new password', 'other');
    await save();
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(screen.getByText('The passwords do not match.')).toBeTruthy();

    await fill('New password', 'long enough');
    await fill('Confirm new password', 'long enough');
    await save();
    expect(await screen.findByText('Your temporary password is incorrect.')).toBeTruthy();

    await fill('Temporary password', 'temporary');
    await save();
    expect(await screen.findByText('Student records')).toBeTruthy();
  });
});

describe('changing a password', () => {
  const fill = async (label: string, value: string) => userEvent.type(await screen.findByLabelText(label), value);

  it.each(['TEACHER', 'STUDENT', 'SCHOOL_ADMIN'])('makes a %s replace a temporary password, wherever they go', async (role) => {
    server.cookie = true;
    server.me = { ...user, role, must_change_password: true };
    const view = open('/app/students');
    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeTruthy();
    expect(at()).toBe('/choose-password');
    view.unmount();
    open('/change-password');
    expect(await screen.findByLabelText('Temporary password')).toBeTruthy();
    await fill('Temporary password', 'temporary');
    await fill('New password', 'long enough');
    await fill('Confirm new password', 'long enough');
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(await screen.findByText({ SCHOOL_ADMIN: 'Dashboard', TEACHER: 'Teacher dashboard', STUDENT: 'No screens for this account yet' }[role]!)).toBeTruthy();
  });

  it('is open to a student, and checks the current password', async () => {
    server.cookie = true;
    server.me = { ...user, role: 'STUDENT' };
    open('/app/dashboard');
    await userEvent.click(await screen.findByRole('link', { name: 'Change password' }));
    await fill('Current password', 'mistyped');
    await fill('New password', 'long enough');
    await fill('Confirm new password', 'long enough');
    const save = () => userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    await save();
    expect(await screen.findByText('Your current password is incorrect.')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText('Current password'));
    await fill('Current password', 'temporary');
    await save();
    expect(await screen.findByText(/^Password changed/)).toBeTruthy();
    expect((screen.getByLabelText('New password') as HTMLInputElement).value).toBe('');
  });
});

describe('a forgotten password', () => {
  const sentTo = (path: string) => vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith(path)).map(([, init]) => JSON.parse(init!.body as string));

  it('carries the typed name over, and never says whether the account exists', async () => {
    open('/login');
    await userEvent.type(await screen.findByLabelText('Email or username'), 'ama@test.edu.gh');
    await userEvent.click(screen.getByRole('link', { name: 'Forgot your password?' }));
    expect((await screen.findByLabelText('Email or username') as HTMLInputElement).value).toBe('ama@test.edu.gh');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeTruthy();
    expect(screen.getByText(/If this account has an email address/)).toBeTruthy();
    expect(sentTo('/auth/forgot-password')).toEqual([{ login: 'ama@test.edu.gh' }]);
  });

  it('asks for a name, and stays on the form when the link could not be requested', async () => {
    open('/forgot-password');
    await userEvent.click(await screen.findByRole('button', { name: 'Send reset link' }));
    expect(screen.getByText('Enter your email or username.')).toBeTruthy();
    server.offline = true;
    await userEvent.type(screen.getByLabelText('Email or username'), 'ama');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Unable to reach the server');
  });

  const choose = async () => {
    await userEvent.type(await screen.findByLabelText('New password'), 'long enough');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'long enough');
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }));
  };

  it('sets a new password from the link, hides the token and signs this browser out', async () => {
    server.cookie = true;
    open('/reset-password#token=good');
    await screen.findByLabelText('New password');
    expect(screen.getByTestId('hash').textContent).toBe('');
    await choose();
    expect(await screen.findByRole('heading', { name: 'Password changed' })).toBeTruthy();
    expect(sentTo('/auth/reset-password')).toEqual([{ token: 'good', new_password: 'long enough' }]);
    await waitFor(() => expect(server.cookie).toBe(false));
    await userEvent.click(screen.getByRole('link', { name: 'Go to sign in' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy();
  });

  it('offers a new link when the old one is used, expired or incomplete', async () => {
    const view = open('/reset-password#token=used');
    await choose();
    expect(await screen.findByRole('heading', { name: 'This link does not work' })).toBeTruthy();
    view.unmount();
    open('/reset-password');
    await userEvent.click(await screen.findByRole('link', { name: 'Get a new link' }));
    expect(at()).toBe('/forgot-password');
  });
});

describe('signing out', () => {
  it('ends the session and does not bring the next person to the same screen', async () => {
    server.cookie = true;
    open('/app/students');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await screen.findByRole('heading', { name: 'Welcome back' });
    await waitFor(() => expect(server.cookie).toBe(false));
    await submitSignIn();
    expect(await screen.findByText('Dashboard')).toBeTruthy();
  });

  it('warns when the server was not told, and finishes the sign-out on the next opening', async () => {
    server.cookie = true;
    const view = open('/app/students');
    const button = await screen.findByRole('button', { name: 'Sign out' });
    server.offline = true;
    await userEvent.click(button);
    expect((await screen.findByRole('alert')).textContent).toContain('you may still be signed in');

    view.unmount();
    server.offline = false;
    open('/app/students');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    expect(server.cookie).toBe(false);
  });
});
