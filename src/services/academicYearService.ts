import type { AcademicYear } from '../types/academicYear';
import { USE_FIXTURES, apiGet } from './apiClient';

// GET /academic-years (docs/api-contract.md §10.17): newest first.
export async function listAcademicYears(): Promise<AcademicYear[]> {
  if (USE_FIXTURES) return (await import('./fixtures/academicYears')).academicYears();
  return apiGet<AcademicYear[]>('/academic-years');
}
