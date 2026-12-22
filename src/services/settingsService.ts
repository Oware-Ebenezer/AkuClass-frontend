import type { GradingSettings } from '../types/settings';
import { USE_FIXTURES, apiGet, apiPut } from './apiClient';

const fx = () => import('./fixtures/settings');

// Contract §9.27, §10.8.
/** Null until the school has saved them. */
export async function getGradingSettings(): Promise<GradingSettings | null> {
  if (USE_FIXTURES) return (await fx()).readGrading();
  return apiGet<GradingSettings | null>('/grading-settings');
}

export async function saveGradingSettings(payload: GradingSettings): Promise<GradingSettings> {
  if (USE_FIXTURES) return (await fx()).writeGrading(payload);
  return apiPut<GradingSettings>('/grading-settings', payload);
}
