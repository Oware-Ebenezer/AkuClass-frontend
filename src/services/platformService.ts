import type { AccountStatus, SignInAccount } from '../types';
import type { PaginatedResponse } from '../types/api';
import type {
  AdminCreateResult, AdminPayload, AuditEntry, AuditListParams, PlatformDashboard, SchoolAdmin, SchoolDetail, SchoolListItem, SchoolListParams, SchoolPayload, SchoolStatus,
} from '../types/platform';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPatch, apiPost } from './apiClient';

// Only for a Super Admin (docs/api-contract.md §7.1, §10.12, §10.18–§10.20).
const fx = () => import('./fixtures/schools');
const school = (id: string) => `/schools/${encodeURIComponent(id)}`;
const admin = (id: string) => `/school-admins/${encodeURIComponent(id)}`;

export async function getPlatformDashboard(): Promise<PlatformDashboard> {
  if (USE_FIXTURES) return (await fx()).platformDashboard();
  return apiGet<PlatformDashboard>('/dashboard/super-admin');
}

export async function listSchools(params: SchoolListParams): Promise<PaginatedResponse<SchoolListItem>> {
  if (USE_FIXTURES) return (await fx()).querySchools(params);
  return apiGetPage<SchoolListItem>(`/schools${toQuery(params)}`);
}

export async function getSchool(id: string): Promise<SchoolDetail> {
  if (USE_FIXTURES) return (await fx()).schoolDetail(id);
  return apiGet<SchoolDetail>(school(id));
}

export async function createSchool(payload: SchoolPayload): Promise<{ id: string }> {
  if (USE_FIXTURES) return (await fx()).addSchool(payload);
  return apiPost<{ id: string }>('/schools', payload);
}

export async function updateSchool(id: string, patch: Partial<SchoolPayload>): Promise<void> {
  if (USE_FIXTURES) return (await fx()).patchSchool(id, patch);
  await apiPatch<unknown>(school(id), patch);
}

export async function setSchoolStatus(id: string, status: SchoolStatus): Promise<void> {
  if (USE_FIXTURES) return (await fx()).setSchoolStatus(id, status);
  await apiPatch<unknown>(`${school(id)}/status`, { status });
}

export async function listSchoolAdmins(schoolId: string): Promise<SchoolAdmin[]> {
  if (USE_FIXTURES) return (await fx()).adminsOf(schoolId);
  return apiGet<SchoolAdmin[]>(`${school(schoolId)}/admins`);
}

export async function createSchoolAdmin(schoolId: string, payload: AdminPayload): Promise<AdminCreateResult> {
  if (USE_FIXTURES) return (await fx()).addAdmin(schoolId, payload);
  return apiPost<AdminCreateResult>(`${school(schoolId)}/admins`, payload);
}

export async function updateSchoolAdmin(id: string, patch: Partial<AdminPayload>): Promise<void> {
  if (USE_FIXTURES) return (await fx()).patchAdmin(id, patch);
  await apiPatch<unknown>(admin(id), patch);
}

export async function setSchoolAdminStatus(id: string, status: AccountStatus): Promise<void> {
  if (USE_FIXTURES) return (await fx()).setAdminStatus(id, status);
  await apiPatch<unknown>(`${admin(id)}/status`, { status });
}

/** Contract §6.9: a new temporary password, and signed out everywhere. */
export async function resetSchoolAdminPassword(id: string): Promise<SignInAccount> {
  if (USE_FIXTURES) return (await fx()).resetAdminPassword(id);
  return (await apiPost<{ account: SignInAccount }>(`${admin(id)}/reset-password`, {})).account;
}

export async function listAuditLogs(params: AuditListParams): Promise<PaginatedResponse<AuditEntry>> {
  if (USE_FIXTURES) return (await import('./fixtures/auditLog')).queryAuditLog(params);
  return apiGetPage<AuditEntry>(`/audit-logs${toQuery(params)}`);
}
