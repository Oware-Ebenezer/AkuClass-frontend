import type { PaginatedResponse } from '../types/api';
import type { Student, StudentCreatePayload, StudentCreateResult, StudentDetail, StudentListParams, StudentSummary } from '../types/student';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPost } from './apiClient';

export async function listStudents(params: StudentListParams): Promise<PaginatedResponse<Student>> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).queryStudents(params);
  return apiGetPage<Student>(`/students${toQuery(params)}`);
}

export async function getStudent(studentId: string): Promise<StudentDetail> {
  if (USE_FIXTURES) return (await import('./fixtures/students')).studentDetail(studentId);
  return apiGet<StudentDetail>(`/students/${encodeURIComponent(studentId)}`);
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
