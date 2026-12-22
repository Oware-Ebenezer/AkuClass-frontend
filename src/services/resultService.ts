import type { PaginatedResponse } from '../types/api';
import type { ResultContext, ResultCorrection, ResultListParams, ResultRow, ResultsSummary, SaveResultPayload } from '../types/result';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPatch, apiPost } from './apiClient';

const fx = () => import('./fixtures/results');

export async function listResults(params: ResultListParams): Promise<PaginatedResponse<ResultRow>> {
  if (USE_FIXTURES) return (await fx()).queryResults(params);
  return apiGetPage<ResultRow>(`/results${toQuery(params)}`);
}

// GET /results/summary (docs/api-contract.md §10.8, §10.15). Response fields are still TBD (§18);
// the screen still works if it fails.
export async function getResultsSummary(ctx: ResultContext): Promise<ResultsSummary> {
  if (USE_FIXTURES) return (await fx()).resultsSummary(ctx);
  return apiGet<ResultsSummary>(`/results/summary${toQuery(ctx)}`);
}

// Existing result -> PATCH /results/{id}; first entry -> POST /results.
export async function saveResult(ctx: ResultContext, studentId: string, resultId: string | null, payload: SaveResultPayload): Promise<ResultRow> {
  if (USE_FIXTURES) return (await fx()).saveResult(ctx, studentId, payload);
  if (resultId) return apiPatch<ResultRow>(`/results/${encodeURIComponent(resultId)}`, payload);
  return apiPost<ResultRow>('/results', { ...ctx, student_id: studentId, ...payload });
}

/** What was changed after the term closed, newest first (docs/api-contract.md §9.31). */
export async function getCorrections(resultId: string): Promise<ResultCorrection[]> {
  if (USE_FIXTURES) return (await fx()).correctionsOf(resultId);
  return apiGet<ResultCorrection[]>(`/results/${encodeURIComponent(resultId)}/corrections`);
}

/** Makes the class's results for the term visible to its students, in every subject (docs/api-contract.md §9.26). */
export async function releaseResults(payload: { class_id: string; term_id: string }): Promise<void> {
  if (USE_FIXTURES) return (await fx()).releaseResults(payload);
  await apiPost<unknown>('/results/releases', payload);
}
