import type { ChangePasswordPayload, CurrentUser, ResetPasswordPayload } from '../types/auth';
import * as api from './apiClient';
import { USE_FIXTURES } from './apiClient';

const fx = () => import('./fixtures/auth');

export async function signIn(login: string, password: string): Promise<void> {
  if (USE_FIXTURES) await (await fx()).login(login, password);
  else await api.login(login, password);
  setSignOutPending(false);
}

// Restores the session after a reload, from the refresh cookie (contract §6.10).
export async function restoreSession(): Promise<void> {
  if (USE_FIXTURES) return (await fx()).refresh();
  return api.refreshSession();
}

export async function getCurrentUser(): Promise<CurrentUser> {
  if (USE_FIXTURES) return (await fx()).me();
  return api.apiGet<CurrentUser>('/auth/me');
}

// Contract §6.6: responds 204; a wrong current password is a 422 on current_password.
export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  if (USE_FIXTURES) return (await fx()).changePassword(payload);
  await api.apiPost<unknown>('/auth/change-password', payload);
}

// Contract §6.11. Answers the same whether or not the account exists.
export async function requestPasswordReset(login: string): Promise<void> {
  if (USE_FIXTURES) return (await fx()).forgotPassword(login);
  await api.apiPost<unknown>('/auth/forgot-password', { login });
}

/** Contract §6.11. A used, expired or unknown link is refused with RESET_LINK_INVALID. */
export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  if (USE_FIXTURES) return (await fx()).resetPassword(payload);
  await api.apiPost<unknown>('/auth/reset-password', payload);
}

// Only the server can clear the refresh cookie. If it cannot be reached, the cookie stays and a reload
// would sign the user back in, so the unfinished sign-out is remembered and tried again on opening.
const PENDING_KEY = 'akuclass.sign-out-pending';
function setSignOutPending(pending: boolean) {
  try {
    if (pending) localStorage.setItem(PENDING_KEY, '1');
    else localStorage.removeItem(PENDING_KEY);
  } catch { /* storage blocked: the sign-in page still shows the warning */ }
}
export function isSignOutPending(): boolean {
  try { return localStorage.getItem(PENDING_KEY) !== null; } catch { return false; }
}

export async function signOut(): Promise<void> {
  setSignOutPending(true);
  if (USE_FIXTURES) await (await fx()).logout();
  else await api.logout();
  setSignOutPending(false);
}
