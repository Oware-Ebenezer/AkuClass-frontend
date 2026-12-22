import type { AccountStatus, Division, SignInAccount } from '../../types';
import type { AdministrativeScope, SchoolType } from '../../types/auth';
import type { FieldError, PaginatedResponse } from '../../types/api';
import type {
  AdminCreateResult, AdminPayload, AttentionReason, PlatformDashboard, SchoolAdmin, SchoolDetail, SchoolListItem, SchoolListParams, SchoolPayload, SchoolStatus,
} from '../../types/platform';
import { DIVISIONS_OF, managedDivisions } from '../../utils/divisions';
import { ApiError } from '../apiClient';
import { needSuperAdmin, record } from './auditLog';
import { yearsOfSchool } from './calendarStore';
import { giveTemporaryPassword, loginTaken, syncSchool, updateAccount } from './auth';
import { tempPassword } from './students';

// Dev-only schools and their admins (contract §10.18, §10.19). Ids of the first ones match fixtures/auth.ts.
const delay = () => new Promise((r) => setTimeout(r, 250));
type School = Omit<SchoolDetail, 'counts' | 'active_academic_year'> & { students: number; teachers: number };

const activeYearOf = (id: string) => { const y = yearsOfSchool(id).find((x) => x.status === 'ACTIVE'); return y ? { id: y.id, name: y.name } : null; };
const made = '2026-09-01T08:00:00Z';
const school = (id: string, name: string, code: string, school_type: SchoolType, students: number, teachers: number, extra: Partial<School> = {}): School => ({
  id, name, code, school_type, students, teachers, status: 'ACTIVE', address: 'P.O. Box 12, Kumasi', phone: '+233322000000', email: `office@${code.toLowerCase()}.edu.gh`, created_at: made, ...extra,
});
const schools: School[] = [
  school('sch-1', 'AkuClass Academy', 'AKC0482', 'JHS_SHS', 842, 48),
  school('sch-2', 'Sample JHS', 'JHS0001', 'JHS', 310, 17),
  school('sch-3', 'Sample SHS', 'SHS0001', 'SHS', 520, 31),
  school('sch-4', 'Hillside School', 'HLS0004', 'JHS', 95, 8, { status: 'SUSPENDED' }),
  school('sch-5', 'Lakeview School', 'LKV0005', 'JHS_SHS', 0, 0, { address: null, phone: null, email: null, created_at: '2026-12-18T10:00:00Z' }),
];

const admin = (id: string, school_id: string, first_name: string, last_name: string, email: string, administrative_scope: AdministrativeScope, extra: Partial<SchoolAdmin> = {}): SchoolAdmin => ({
  id, school_id, first_name, other_names: null, last_name, display_name: `${first_name} ${last_name}`, email, administrative_scope, status: 'ACTIVE', must_change_password: false,
  last_login_at: '2026-12-21T07:40:00Z', created_at: made, ...extra,
});
const admins: SchoolAdmin[] = [
  admin('usr-1', 'sch-1', 'Ama', 'Mensah', 'admin@akuclass.edu.gh', 'BOTH'),
  admin('usr-2', 'sch-1', 'Kofi', 'Asante', 'new.admin@akuclass.edu.gh', 'BOTH', { must_change_password: true, last_login_at: null }),
  admin('usr-4', 'sch-1', 'Yaw', 'Boateng', 'inactive@akuclass.edu.gh', 'BOTH', { status: 'INACTIVE' }),
  admin('usr-5', 'sch-1', 'Akosua', 'Frimpong', 'jhs.head@akuclass.edu.gh', 'JHS'),
  admin('usr-6', 'sch-1', 'Daniel', 'Ofori', 'shs.head@akuclass.edu.gh', 'SHS'),
  admin('usr-7', 'sch-2', 'Abena', 'Badu', 'admin@jhs.edu.gh', 'JHS'),
  admin('usr-8', 'sch-3', 'Samuel', 'Darko', 'admin@shs.edu.gh', 'SHS'),
  admin('adm-1', 'sch-4', 'Efua', 'Nyarko', 'admin@hillside.edu.gh', 'JHS'),
];

const notFound = (what: string) => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', `${what} was not found.`);
const field = (status: 409 | 422, name: string, code: FieldError['code'], message: string) =>
  new ApiError(status === 409 ? 'conflict' : 'validation', status, status === 409 ? 'CONFLICT' : 'VALIDATION_ERROR', message, [{ field: name, code, message }]);

function findSchool(id: string): School {
  needSuperAdmin();
  const s = schools.find((x) => x.id === id);
  if (!s) throw notFound('School');
  return s;
}
function findAdmin(id: string): SchoolAdmin {
  needSuperAdmin();
  const a = admins.find((x) => x.id === id);
  if (!a) throw notFound('Admin');
  return a;
}
const activeAdmins = (id: string) => admins.filter((a) => a.school_id === id && a.status === 'ACTIVE');
const listItem = (s: School): SchoolListItem => ({
  id: s.id, name: s.name, code: s.code, school_type: s.school_type, status: s.status, counts: { students: s.students, teachers: s.teachers, active_admins: activeAdmins(s.id).length }, created_at: s.created_at,
});

export async function querySchools(p: SchoolListParams): Promise<PaginatedResponse<SchoolListItem>> {
  await delay();
  needSuperAdmin();
  const q = p.search?.toLowerCase();
  const rows = schools.filter((s) => (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) && (!p.status || s.status === p.status) && (!p.school_type || s.school_type === p.school_type))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size).map(listItem),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

export async function schoolDetail(id: string): Promise<SchoolDetail> {
  await delay();
  const s = findSchool(id);
  return { ...listItem(s), address: s.address, phone: s.phone, email: s.email, active_academic_year: activeYearOf(s.id) };
}

function checked(p: Partial<SchoolPayload>, id?: string): Partial<SchoolPayload> {
  const code = p.code?.trim().toUpperCase();
  if (p.name !== undefined && !p.name.trim()) throw field(422, 'name', 'REQUIRED', 'Enter the name of the school.');
  if (code !== undefined && !/^[A-Z0-9]{3,10}$/.test(code)) throw field(422, 'code', 'INVALID', 'Use 3 to 10 letters and digits.');
  if (code !== undefined && schools.some((s) => s.code === code && s.id !== id)) throw field(409, 'code', 'DUPLICATE', 'Another school already uses this code.');
  return { ...p, ...(code !== undefined && { code }) };
}

export async function addSchool(p: SchoolPayload): Promise<{ id: string }> {
  await delay();
  needSuperAdmin();
  const s: School = { ...p, ...checked(p), id: `sch-${schools.length + 1}`, status: 'ACTIVE', students: 0, teachers: 0, created_at: new Date().toISOString() };
  schools.push(s);
  record('school.create', s, s.id, Object.keys(p));
  return { id: s.id };
}

export async function patchSchool(id: string, p: Partial<SchoolPayload>): Promise<void> {
  await delay();
  const s = findSchool(id);
  const next = checked(p, id);
  const refuse = (e: ApiError) => { record('school.update', s, id, Object.keys(p), e.code); return e; };
  if (next.code !== undefined && next.code !== s.code && s.students) throw refuse(field(409, 'code', 'INVALID', 'The code cannot change once the school has students, because their usernames are built from it.'));
  const type = next.school_type;
  if (type) {
    // Removing a division is refused while anything still uses it (contract §8.1).
    const removed = DIVISIONS_OF[s.school_type].filter((d: Division) => !DIVISIONS_OF[type].includes(d));
    const inUse = removed.find((d) => s.students || admins.some((a) => a.school_id === id && managedDivisions(s.school_type, a.administrative_scope).includes(d)));
    if (inUse) throw refuse(field(409, 'school_type', 'INVALID', `${inUse} cannot be removed while the school has active ${inUse} classes, or an admin who manages ${inUse}.`));
  }
  Object.assign(s, next);
  syncSchool(s);
  record('school.update', s, id, Object.keys(p));
}

export async function setSchoolStatus(id: string, status: SchoolStatus): Promise<void> {
  await delay();
  const s = findSchool(id);
  s.status = status;
  syncSchool(s);
  record('school.update_status', s, id, ['status']);
}

export async function adminsOf(schoolId: string): Promise<SchoolAdmin[]> {
  await delay();
  findSchool(schoolId);
  return admins.filter((a) => a.school_id === schoolId).map((a) => ({ ...a }));
}

const nameOf = (p: Pick<AdminPayload, 'first_name' | 'other_names' | 'last_name'>) => [p.first_name, p.other_names, p.last_name].filter(Boolean).join(' ');
function needFit(s: School, p: Partial<AdminPayload>, id?: string) {
  if (p.administrative_scope && (p.administrative_scope === 'BOTH' ? s.school_type !== 'JHS_SHS' : !DIVISIONS_OF[s.school_type].includes(p.administrative_scope))) {
    throw field(422, 'administrative_scope', 'INVALID', 'This school does not have that division.');
  }
  if (p.email && (admins.some((a) => a.email === p.email && a.id !== id) || loginTaken(p.email, id))) throw field(409, 'email', 'DUPLICATE', 'Someone on AkuClass already uses this email address.');
}
function newAccount(a: SchoolAdmin): SignInAccount {
  const temporary_password = tempPassword();
  giveTemporaryPassword({ id: a.id, role: 'SCHOOL_ADMIN', display_name: a.display_name, login: a.email, email: a.email }, temporary_password);
  const s = schools.find((x) => x.id === a.school_id)!;
  updateAccount(a.id, {
    status: a.status, administrative_scope: a.administrative_scope, school: { id: s.id, name: s.name, code: s.code, school_type: s.school_type, logo_url: null },
  });
  syncSchool(s);
  a.must_change_password = true;
  return { username: a.email, temporary_password };
}
const schoolOf = (a: SchoolAdmin) => schools.find((s) => s.id === a.school_id)!;

export async function addAdmin(schoolId: string, p: AdminPayload): Promise<AdminCreateResult> {
  await delay();
  const s = findSchool(schoolId);
  needFit(s, p);
  const a: SchoolAdmin = { ...p, id: `adm-${admins.length + 1}`, school_id: schoolId, display_name: nameOf(p), status: 'ACTIVE', must_change_password: true, last_login_at: null, created_at: new Date().toISOString() };
  admins.push(a);
  record('school_admin.create', s, a.id, Object.keys(p));
  const account = newAccount(a);
  return { admin: { ...a }, account };
}

export async function patchAdmin(id: string, p: Partial<AdminPayload>): Promise<void> {
  await delay();
  const a = findAdmin(id);
  needFit(schoolOf(a), p, id);
  Object.assign(a, p);
  a.display_name = nameOf(a);
  updateAccount(id, { display_name: a.display_name, login: a.email, email: a.email, administrative_scope: a.administrative_scope });
  record('school_admin.update', schoolOf(a), id, Object.keys(p));
}

export async function setAdminStatus(id: string, status: AccountStatus): Promise<void> {
  await delay();
  const a = findAdmin(id);
  a.status = status;
  updateAccount(id, { status });
  record('school_admin.update_status', schoolOf(a), id, ['status']);
}

export async function resetAdminPassword(id: string): Promise<SignInAccount> {
  await delay();
  const a = findAdmin(id);
  if (a.status !== 'ACTIVE') {
    record('school_admin.reset_password', schoolOf(a), id, [], 'CONFLICT');
    throw new ApiError('conflict', 409, 'CONFLICT', 'Make this admin active before resetting their password.');
  }
  record('school_admin.reset_password', schoolOf(a), id);
  return newAccount(a);
}

export async function platformDashboard(): Promise<PlatformDashboard> {
  await delay();
  needSuperAdmin();
  const active = schools.filter((s) => s.status === 'ACTIVE');
  const sum = (pick: (s: School) => number) => active.reduce((n, s) => n + pick(s), 0);
  const reasons = (s: School): AttentionReason[] => {
    const now = activeAdmins(s.id);
    return [
      ...(now.length ? [] : ['NO_ACTIVE_ADMIN' as const]), ...(activeYearOf(s.id) ? [] : ['NO_ACTIVE_YEAR' as const]),
      ...(s.school_type === 'JHS_SHS' && now.length && !now.some((a) => a.administrative_scope === 'BOTH') ? ['NO_COMBINED_ADMIN' as const] : []),
    ];
  };
  return {
    schools: { total: schools.length, active: active.length, suspended: schools.length - active.length },
    students: sum((s) => s.students), teachers: sum((s) => s.teachers), school_admins: sum((s) => activeAdmins(s.id).length),
    attention: active.map((s) => ({ school: { id: s.id, name: s.name }, reasons: reasons(s) })).filter((x) => x.reasons.length),
  };
}
