import type { AcademicYear, Term } from '../types/academicYear';
import type { ClosingCheck, DatesPatch, TermPayload, TermTeaching, YearPayload } from '../types/calendar';
import { USE_FIXTURES, apiDelete, apiGet, apiPatch, apiPost } from './apiClient';

const fx = () => import('./fixtures/calendar');
const year = (id: string) => `/academic-years/${encodeURIComponent(id)}`;
const term = (id: string) => `/terms/${encodeURIComponent(id)}`;

// GET /academic-years (docs/api-contract.md §10.17): newest first.
export async function listAcademicYears(): Promise<AcademicYear[]> {
  if (USE_FIXTURES) return (await import('./fixtures/academicYears')).academicYears();
  return apiGet<AcademicYear[]>('/academic-years');
}

// The rules for every change are in docs/api-contract.md §9.5 and §9.6.
export async function createYear(payload: YearPayload): Promise<AcademicYear> {
  if (USE_FIXTURES) return (await fx()).addYear(payload);
  return apiPost<AcademicYear>('/academic-years', payload);
}
export async function updateYear(id: string, patch: DatesPatch): Promise<AcademicYear> {
  if (USE_FIXTURES) return (await fx()).patchYear(id, patch);
  return apiPatch<AcademicYear>(year(id), patch);
}
/** Opens a planned year, or a closed one again. What was prepared for it takes effect now (§10.21). */
export async function openYear(id: string): Promise<AcademicYear> {
  if (USE_FIXTURES) return (await fx()).openYear(id);
  return apiPost<AcademicYear>(`${year(id)}/open`, {});
}
export async function closeYear(id: string): Promise<AcademicYear> {
  if (USE_FIXTURES) return (await fx()).closeYear(id);
  return apiPost<AcademicYear>(`${year(id)}/close`, {});
}
export async function deleteYear(id: string): Promise<void> {
  if (USE_FIXTURES) return (await fx()).deleteYear(id);
  await apiDelete(year(id));
}

export async function createTerm(yearId: string, payload: TermPayload): Promise<Term> {
  if (USE_FIXTURES) return (await fx()).addTerm(yearId, payload);
  return apiPost<Term>(`${year(yearId)}/terms`, payload);
}
export async function updateTerm(id: string, patch: DatesPatch): Promise<Term> {
  if (USE_FIXTURES) return (await fx()).patchTerm(id, patch);
  return apiPatch<Term>(term(id), patch);
}
export async function openTerm(id: string): Promise<Term> {
  if (USE_FIXTURES) return (await fx()).openTerm(id);
  return apiPost<Term>(`${term(id)}/open`, {});
}
export async function closeTerm(id: string): Promise<Term> {
  if (USE_FIXTURES) return (await fx()).closeTerm(id);
  return apiPost<Term>(`${term(id)}/close`, {});
}
export async function deleteTerm(id: string): Promise<void> {
  if (USE_FIXTURES) return (await fx()).deleteTerm(id);
  await apiDelete(term(id));
}
/** What is unfinished before a term closes. It never blocks closing. */
export async function getClosingCheck(id: string): Promise<ClosingCheck> {
  if (USE_FIXTURES) return (await fx()).closingCheck(id);
  return apiGet<ClosingCheck>(`${term(id)}/closing-check`);
}
/** Who teaches what now, to check when a term opens. */
export async function getTermTeaching(id: string): Promise<TermTeaching> {
  if (USE_FIXTURES) return (await fx()).termTeaching(id);
  return apiGet<TermTeaching>(`${term(id)}/teaching`);
}
