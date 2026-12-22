import type { DashboardSummary } from '../types';
import { USE_FIXTURES, apiGet } from './apiClient';

// Endpoint per docs/api-contract.md §10.12. The response shape is NOT yet defined by the contract (§18).
export async function getDashboardSummary(): Promise<DashboardSummary> {
  if (USE_FIXTURES) {
    return (await import('./fixtures/dashboard')).dashboardFixture();
  }
  return apiGet<DashboardSummary>('/dashboard/school-admin');
}
