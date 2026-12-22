import { MIN_PASSWORD_LENGTH, type ChangePasswordPayload, type CurrentUser, type ResetPasswordPayload, type SchoolType } from '../../types/auth';
import type { FieldError } from '../../types/api';
import { managedDivisions } from '../../utils/divisions';
import { ApiError } from '../apiClient';

// Dev-only accounts for trying the sign-in flows without the backend. Not used by, or built into, production.
const delay = () => new Promise((r) => setTimeout(r, 300));
const PASSWORD = 'sample-password';

// `email` receives reset links. For staff it is also the login; a student may have none.
// `person_id` is the linked student, teacher or school admin record.
interface Account extends Omit<CurrentUser, 'academic_context'> { login: string; email?: string | null; password: string; person_id?: string; }

const base = {
  role: 'SCHOOL_ADMIN',
  status: 'ACTIVE',
  must_change_password: false,
  administrative_scope: 'BOTH',
  school: { id: 'sch-1', name: 'AkuClass Academy', code: 'AKC0482', school_type: 'JHS_SHS', logo_url: null },
  password: PASSWORD,
} satisfies Partial<Account>;

const accounts: Account[] = [
  { ...base, id: 'usr-1', display_name: 'Ama Mensah', login: 'admin@akuclass.edu.gh' },
  // Signs in with a temporary password and must choose a new one.
  { ...base, id: 'usr-2', display_name: 'Kofi Asante', login: 'new.admin@akuclass.edu.gh', must_change_password: true },
  // Class teacher of JHS 1A, who also teaches Mathematics there and in JHS 1D.
  { ...base, id: 'usr-3', display_name: 'Mrs. Adwoa Boateng', login: 'teacher@akuclass.edu.gh', role: 'TEACHER', administrative_scope: null, person_id: 't-1' },
  { ...base, id: 'usr-4', display_name: 'Yaw Boateng', login: 'inactive@akuclass.edu.gh', status: 'INACTIVE' },
  // Heads of one division of the same combined school.
  { ...base, id: 'usr-5', display_name: 'Akosua Frimpong', login: 'jhs.head@akuclass.edu.gh', administrative_scope: 'JHS' },
  { ...base, id: 'usr-6', display_name: 'Daniel Ofori', login: 'shs.head@akuclass.edu.gh', administrative_scope: 'SHS' },
  // Schools with one division.
  { ...base, id: 'usr-7', display_name: 'Abena Badu', login: 'admin@jhs.edu.gh', administrative_scope: 'JHS',
    school: { id: 'sch-2', name: 'Sample JHS', code: 'JHS0001', school_type: 'JHS', logo_url: null } },
  { ...base, id: 'usr-8', display_name: 'Samuel Darko', login: 'admin@shs.edu.gh', administrative_scope: 'SHS',
    school: { id: 'sch-3', name: 'Sample SHS', code: 'SHS0001', school_type: 'SHS', logo_url: null } },
  // A teacher without classes and a student, both at their first sign-in. The student has no email.
  { ...base, id: 'usr-9', display_name: 'Kwesi Appiah', login: 'new.teacher@akuclass.edu.gh', role: 'TEACHER', administrative_scope: null, must_change_password: true },
  { ...base, id: 'usr-10', display_name: 'Adwoa Sarpong', login: 'akc0482.new-student', email: null, role: 'STUDENT', administrative_scope: null, must_change_password: true },
  // Works for AkuClass, not for a school.
  { ...base, id: 'usr-11', display_name: 'Esi Quaye', login: 'super.admin@akuclass.edu.gh', role: 'SUPER_ADMIN', administrative_scope: null, school: null },
];
const suspendedSchools = new Set<string>();
const findAccount = (name: string) => { const key = name.trim().toLowerCase(); return accounts.find((a) => a.login === key || a.email === key); };

const accountOf = (personId: string) => accounts.find((a) => a.person_id === personId || a.id === personId);
export const loginTaken = (email: string, exceptPersonId?: string) => { const a = findAccount(email); return !!a && a !== (exceptPersonId && accountOf(exceptPersonId)); };
/** Keeps the accounts of a school in step with its record. */
export function syncSchool(s: { id: string; name: string; code: string; school_type: SchoolType; status: 'ACTIVE' | 'SUSPENDED' }) {
  if (s.status === 'ACTIVE') suspendedSchools.delete(s.id); else suspendedSchools.add(s.id);
  accounts.forEach((a) => { if (a.school?.id === s.id) a.school = { ...a.school, name: s.name, code: s.code, school_type: s.school_type }; });
}
/** Lets a student, teacher or school admin sign in with the temporary password they were just given. Lost on reload, like all sample changes. */
export function giveTemporaryPassword(person: { id: string; role: 'STUDENT' | 'TEACHER' | 'SCHOOL_ADMIN'; display_name: string; login: string; email: string | null }, password: string) {
  const account = accountOf(person.id);
  const now = { display_name: person.display_name, login: person.login.toLowerCase(), email: person.email?.toLowerCase() ?? null, password, must_change_password: true };
  if (account) Object.assign(account, now);
  else accounts.push({ ...base, ...now, id: `acc-${person.id}`, person_id: person.id, role: person.role, administrative_scope: null, school: signedIn()?.school ?? base.school });
}
/** Keeps the account in step with a changed student, teacher or school admin record, if they have an account here. */
export function updateAccount(personId: string, changes: Partial<Pick<Account, 'status' | 'login' | 'email' | 'display_name' | 'administrative_scope' | 'school'>>) {
  const account = accountOf(personId);
  if (account) Object.assign(account, changes);
}

// Stands in for the refresh cookie, so a reload keeps you signed in. Holds an id, never a token.
const SESSION_KEY = 'akuclass.dev-session';
export const signedIn = () => accounts.find((a) => a.id === localStorage.getItem(SESSION_KEY));

const LIMIT = 5;
const WINDOW_MS = 15 * 60_000;
const failures = new Map<string, number[]>();

export async function login(name: string, password: string): Promise<void> {
  await delay();
  const key = name.trim().toLowerCase();
  const recent = (failures.get(key) ?? []).filter((t) => t > Date.now() - WINDOW_MS);
  if (recent.length >= LIMIT) {
    throw new ApiError('unknown', 429, 'TOO_MANY_ATTEMPTS', undefined, [], Math.ceil((recent[0] + WINDOW_MS - Date.now()) / 1000));
  }
  const account = findAccount(name);
  if (!account || account.password !== password) {
    failures.set(key, [...recent, Date.now()]);
    throw new ApiError('unauthenticated', 401, 'INVALID_CREDENTIALS');
  }
  if (account.status !== 'ACTIVE' || (account.school && suspendedSchools.has(account.school.id))) throw new ApiError('forbidden', 403, 'ACCOUNT_INACTIVE');
  failures.delete(key);
  localStorage.setItem(SESSION_KEY, account.id);
}

export async function refresh(): Promise<void> {
  if (!signedIn()) throw new ApiError('unauthenticated', 401, 'SESSION_EXPIRED');
}

export async function logout(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
}

export async function me(): Promise<CurrentUser> {
  const account = signedIn();
  if (!account) throw new ApiError('unauthenticated', 401, 'UNAUTHENTICATED');
  const { id, display_name, role, status, must_change_password, administrative_scope, school } = account;
  // For a teacher, the divisions they teach in (contract §6.5). Loaded here because those files need this one.
  const divisions = role === 'TEACHER' ? (await import('./teaching')).divisionsTaught() : school ? managedDivisions(school.school_type, administrative_scope) : [];
  const context = school && (await import('./calendarStore')).contextOf(school.id, divisions);
  return { id, display_name, role, status, must_change_password, administrative_scope, school, academic_context: context };
}

const invalid = (field: string, code: FieldError['code'], message: string) =>
  new ApiError('validation', 422, 'VALIDATION_ERROR', message, [{ field, code, message }]);

export async function changePassword(p: ChangePasswordPayload): Promise<void> {
  await delay();
  const account = signedIn();
  if (!account) throw new ApiError('unauthenticated', 401, 'UNAUTHENTICATED');
  if (p.current_password !== account.password) throw invalid('current_password', 'INVALID', 'The current password is incorrect.');
  if (p.new_password.length < MIN_PASSWORD_LENGTH) throw invalid('new_password', 'INVALID', 'Use at least 8 characters.');
  if (p.new_password === account.password) throw invalid('new_password', 'INVALID', 'Choose a password different from the current one.');
  account.password = p.new_password;
  account.must_change_password = false;
}

// Stand-in for the emailed reset link (contract §6.11).
const RESET_MS = 30 * 60_000;
// Kept in the browser, because opening the link loads the page again.
const LINKS_KEY = 'akuclass.dev-reset-links';
type ResetLinks = Record<string, { id: string; until: number }>;
const readLinks = (): ResetLinks => JSON.parse(localStorage.getItem(LINKS_KEY) ?? '{}');
const writeLinks = (links: ResetLinks) => localStorage.setItem(LINKS_KEY, JSON.stringify(links));

/** The link the backend would email, or null when it would send nothing. */
export function resetLinkFor(name: string): string | null {
  const account = findAccount(name);
  if (!account || account.status !== 'ACTIVE' || account.email === null) return null;
  const others = Object.entries(readLinks()).filter(([, l]) => l.id !== account.id); // only the newest link works
  const token = crypto.randomUUID();
  writeLinks({ ...Object.fromEntries(others), [token]: { id: account.id, until: Date.now() + RESET_MS } });
  return `/reset-password#token=${token}`;
}

export async function forgotPassword(name: string): Promise<void> {
  await delay();
  const link = resetLinkFor(name);
  if (link) console.info(`[sample email] Choose a new password: ${location.origin}${link}`);
}

export async function resetPassword(p: ResetPasswordPayload): Promise<void> {
  await delay();
  const links = readLinks();
  const link = links[p.token];
  const account = link && link.until > Date.now() && accounts.find((a) => a.id === link.id && a.status === 'ACTIVE');
  if (!account) throw new ApiError('validation', 422, 'RESET_LINK_INVALID', 'This link has expired or was already used.');
  if (p.new_password.length < MIN_PASSWORD_LENGTH) throw invalid('new_password', 'INVALID', 'Use at least 8 characters.');
  delete links[p.token];
  writeLinks(links);
  account.password = p.new_password;
  account.must_change_password = false;
  failures.delete(account.login);
}
