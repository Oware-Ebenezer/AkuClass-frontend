import type { OutcomePayload, Preparation, PreparationStudent, PreparationTeaching, TeachingPlan } from '../types/calendar';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiPost, apiPut } from './apiClient';

// Carrying students and teachers into a new year (docs/api-contract.md §10.21).
const fx = () => import('./fixtures/preparation');
const path = (yearId: string) => `/academic-years/${encodeURIComponent(yearId)}/preparation`;

export async function getPreparation(yearId: string): Promise<Preparation> {
  if (USE_FIXTURES) return (await fx()).preparation(yearId);
  return apiGet<Preparation>(path(yearId));
}
export async function getPreparationStudents(yearId: string, classId: string): Promise<PreparationStudent[]> {
  if (USE_FIXTURES) return (await fx()).preparationStudents(yearId, classId);
  return apiGet<PreparationStudent[]>(`${path(yearId)}/students${toQuery({ class_id: classId })}`);
}
/** All of them are saved, or none. */
export async function saveOutcomes(yearId: string, students: OutcomePayload[]): Promise<void> {
  if (USE_FIXTURES) return (await fx()).saveOutcomes(yearId, students);
  await apiPut<unknown>(`${path(yearId)}/students`, { students });
}
export async function getPreparationTeaching(yearId: string, classId: string): Promise<PreparationTeaching> {
  if (USE_FIXTURES) return (await fx()).preparationTeaching(yearId, classId);
  return apiGet<PreparationTeaching>(`${path(yearId)}/teaching${toQuery({ class_id: classId })}`);
}
export async function saveTeaching(yearId: string, classId: string, plan: TeachingPlan): Promise<void> {
  if (USE_FIXTURES) return (await fx()).saveTeaching(yearId, classId, plan);
  await apiPut<unknown>(`${path(yearId)}/teaching`, { class_id: classId, ...plan });
}

/** Gives a class to a student who has none in the active year (docs/api-contract.md §10.4). */
export async function enrollStudent(payload: { student_id: string; class_id: string; start_date: string }): Promise<void> {
  if (USE_FIXTURES) return (await fx()).enrollStudent(payload);
  await apiPost<unknown>('/enrollments', payload);
}
