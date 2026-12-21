import type { ChangePasswordPayload, GradingSettings } from '../types/settings';
import { USE_FIXTURES, apiGet, apiPost, apiPut } from './apiClient';

const fx = () => import('./fixtures/settings');

// Contract §9.27, §10.8.
export async function getGradingSettings(): Promise<GradingSettings> {
  if (USE_FIXTURES) return (await fx()).readGrading();
  return apiGet<GradingSettings>('/grading-settings');
}

export async function saveGradingSettings(payload: GradingSettings): Promise<GradingSettings> {
  if (USE_FIXTURES) return (await fx()).writeGrading(payload);
  return apiPut<GradingSettings>('/grading-settings', payload);
}

// Contract §6.6: responds 204; a wrong current password is a 422 on current_password.
export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  if (USE_FIXTURES) return (await fx()).changePassword(payload);
  await apiPost<unknown>('/auth/change-password', payload);
}
