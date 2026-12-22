import type { PaginatedResponse } from '../types/api';
import type { AccountStatus, SignInAccount } from '../types';
import type { AcademicRecord, Student, StudentCreatePayload, StudentCreateResult, StudentDetail, StudentListParams, StudentPatch, StudentSummary } from '../types/student';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPatch, apiPost } from './apiClient';

export async function listStudents(params: StudentListParams): Promise<PaginatedResponse<Student>> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).queryStudents(params);
  return apiGetPage<Student>(`/students${toQuery(params)}`);
}

export async function getStudent(studentId: string): Promise<StudentDetail> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).studentDetail(studentId);
  return apiGet<StudentDetail>(`/students/${encodeURIComponent(studentId)}`);
}

// GET /students/{id}/academic-record (docs/api-contract.md §10.2.2): results and attendance for one year.
export async function getAcademicRecord(studentId: string, academicYearId: string): Promise<AcademicRecord> {
  if (USE_FIXTURES) return (await import('./fixtures/academicRecord')).academicRecord(studentId, academicYearId);
  return apiGet<AcademicRecord>(`/students/${encodeURIComponent(studentId)}/academic-record${toQuery({ academic_year_id: academicYearId })}`);
}

// GET /students/summary (docs/api-contract.md §10.15). Response fields are still TBD (§18).
export async function getStudentSummary(): Promise<StudentSummary> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).studentSummary();
  return apiGet<StudentSummary>('/students/summary');
}

// POST /students (docs/api-contract.md §10.2.1): creates the account, the student and the first enrollment.
export async function createStudent(payload: StudentCreatePayload): Promise<StudentCreateResult> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).registerStudent(payload);
  return apiPost<StudentCreateResult>('/students', payload);
}

export async function updateStudent(studentId: string, patch: StudentPatch): Promise<void> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).patchStudent(studentId, patch);
  await apiPatch<unknown>(`/students/${encodeURIComponent(studentId)}`, patch);
}

export async function setStudentStatus(studentId: string, status: AccountStatus): Promise<void> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).setStudentStatus(studentId, status);
  await apiPatch<unknown>(`/students/${encodeURIComponent(studentId)}/status`, { status });
}

/** Issues a new temporary password and signs the student out everywhere (docs/api-contract.md §6.9). */
export async function resetStudentPassword(studentId: string): Promise<SignInAccount> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).resetPassword(studentId);
  return (await apiPost<{ account: SignInAccount }>(`/students/${encodeURIComponent(studentId)}/reset-password`, {})).account;
}
