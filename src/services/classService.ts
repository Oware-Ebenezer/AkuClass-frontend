import type { PaginatedResponse } from '../types/api';
import type { ClassDetail, ClassListItem, ClassListParams, ClassPatch, ClassPayload, ClassRosterParams, ClassStatus, ClassSubject } from '../types/class';
import type { SchoolClass, Student } from '../types/student';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPatch, apiPost, apiPut } from './apiClient';
import { listStudents } from './studentService';

export async function listClasses(params: ClassListParams): Promise<PaginatedResponse<ClassListItem>> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).queryClasses(params);
  return apiGetPage<ClassListItem>(`/classes${toQuery(params)}`);
}

// Classes are permanent; enrollments and class teachers are per academic year (docs/api-contract.md §9.7, §10.4).
export async function getClassOptions(academicYearId?: string, status?: ClassStatus): Promise<SchoolClass[]> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).classOptions(status);
  return (await apiGetPage<SchoolClass>(`/classes${toQuery({ page_size: 100, academic_year_id: academicYearId, status })}`)).data;
}

export interface ClassCounts { total: number; jhs: number; shs: number; students: number; }

// Built only from contract endpoints: each figure is the `pagination.total` of a one-row page.
export async function getClassCounts(academicYearId?: string): Promise<ClassCounts> {
  const base = { page: 1, page_size: 1, academic_year_id: academicYearId };
  const [total, jhs, shs, students] = await Promise.all([
    listClasses(base), listClasses({ ...base, division: 'JHS' }), listClasses({ ...base, division: 'SHS' }), listStudents(base),
  ]);
  return { total: total.pagination.total, jhs: jhs.pagination.total, shs: shs.pagination.total, students: students.pagination.total };
}

export async function getClass(classId: string): Promise<ClassDetail> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).classDetail(classId);
  return apiGet<ClassDetail>(`/classes/${encodeURIComponent(classId)}`);
}

export async function listClassStudents(classId: string, params: ClassRosterParams): Promise<PaginatedResponse<Student>> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).queryRoster(classId, params);
  return apiGetPage<Student>(`/classes/${encodeURIComponent(classId)}/students${toQuery(params)}`);
}

/** Each subject with its teacher (docs/api-contract.md §10.5). Without a year, the backend uses the active one. */
export async function getClassSubjects(classId: string, academicYearId?: string): Promise<ClassSubject[]> {
  if (USE_FIXTURES) return (await import('./fixtures/teachers')).classSubjects(classId, academicYearId);
  return (await apiGetPage<ClassSubject>(`/classes/${encodeURIComponent(classId)}/subjects${toQuery({ page_size: 100, academic_year_id: academicYearId })}`)).data;
}

const classPath = (id: string) => `/classes/${encodeURIComponent(id)}`;

export async function createClass(payload: ClassPayload): Promise<ClassListItem> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).addClass(payload);
  return apiPost<ClassListItem>('/classes', payload);
}

export async function updateClass(classId: string, patch: ClassPatch): Promise<ClassListItem> {
  if (USE_FIXTURES) return (await import('./fixtures/classes')).patchClass(classId, patch);
  return apiPatch<ClassListItem>(classPath(classId), patch);
}

export async function setClassTeacher(classId: string, teacherId: string, academicYearId: string): Promise<void> {
  if (USE_FIXTURES) return (await import('./fixtures/teachers')).setClassTeacher(classId, teacherId);
  await apiPut<unknown>(`${classPath(classId)}/class-teacher`, { teacher_id: teacherId, academic_year_id: academicYearId });
}

export async function assignSubject(classId: string, subjectId: string, academicYearId: string): Promise<ClassSubject> {
  if (USE_FIXTURES) return (await import('./fixtures/subjects')).addClassSubject(classId, subjectId);
  return apiPost<ClassSubject>('/class-subjects', { class_id: classId, subject_id: subjectId, academic_year_id: academicYearId });
}

/** `null` leaves the subject without a teacher (docs/api-contract.md §10.5). */
export async function setSubjectTeacher(classSubjectId: string, teacherId: string | null): Promise<ClassSubject> {
  if (USE_FIXTURES) return (await import('./fixtures/teachers')).setSubjectTeacher(classSubjectId, teacherId);
  return apiPut<ClassSubject>(`/class-subjects/${encodeURIComponent(classSubjectId)}/teacher`, { teacher_id: teacherId });
}
