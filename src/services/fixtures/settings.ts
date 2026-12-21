import type { ChangePasswordPayload, GradeBand, GradingSettings } from '../../types/settings';
import { ApiError } from '../apiClient';

// Dev-only data. The contract fixes no default grading (§9.27), so this sample is not a
// recommendation. The results fixture reads it, so saved changes show on the Results screen.
const delay = () => new Promise((r) => setTimeout(r, 200));
const invalid = (message: string) => new ApiError('validation', 422, 'VALIDATION_ERROR', message);

let grading: GradingSettings = {
  class_score_max: 50,
  exam_score_max: 50,
  class_score_weight: 50,
  exam_score_weight: 50,
  grade_bands: [
    { min_total: 80, grade: 'A', label: 'Excellent' },
    { min_total: 70, grade: 'B', label: 'Very Good' },
    { min_total: 60, grade: 'C', label: 'Good' },
    { min_total: 50, grade: 'D', label: 'Credit' },
    { min_total: 40, grade: 'E', label: 'Pass' },
    { min_total: 0, grade: 'F', label: 'Fail' },
  ],
};

const copy = (g: GradingSettings): GradingSettings => ({ ...g, grade_bands: g.grade_bands.map((b) => ({ ...b })) });
export const gradingNow = () => copy(grading);

// Total out of 100 from the two scores, using the school's maxima and weights.
export function totalFor(g: GradingSettings, classScore: number, examScore: number): number {
  const t = (classScore / g.class_score_max) * g.class_score_weight + (examScore / g.exam_score_max) * g.exam_score_weight;
  return Math.round(t * 10) / 10;
}

export const bandFor = (g: GradingSettings, total: number): GradeBand =>
  g.grade_bands.find((b) => total >= b.min_total) ?? g.grade_bands[g.grade_bands.length - 1];

export async function readGrading(): Promise<GradingSettings> {
  await delay();
  return gradingNow();
}

export async function writeGrading(p: GradingSettings): Promise<GradingSettings> {
  await delay();
  const whole = (n: number) => Number.isInteger(n);
  if (!whole(p.class_score_max) || !whole(p.exam_score_max) || p.class_score_max < 1 || p.exam_score_max < 1) throw invalid('Maximum scores must be whole numbers of at least 1.');
  if (!whole(p.class_score_weight) || !whole(p.exam_score_weight) || p.class_score_weight < 0 || p.exam_score_weight < 0) throw invalid('Weights must be whole percentages.');
  if (p.class_score_weight + p.exam_score_weight !== 100) throw invalid('The two weights must add up to 100%.');
  if (p.grade_bands.length === 0) throw invalid('Add at least one grade band.');
  const bands = p.grade_bands.map((b) => ({ min_total: b.min_total, grade: b.grade.trim(), label: b.label.trim() })).sort((a, b) => b.min_total - a.min_total);
  if (bands.some((b) => !b.grade)) throw invalid('Every band needs a grade.');
  if (bands.some((b) => !(b.min_total >= 0 && b.min_total <= 100))) throw invalid('Each band’s lowest total must be between 0 and 100.');
  if (new Set(bands.map((b) => b.min_total)).size !== bands.length) throw invalid('Two bands start at the same total.');
  if (new Set(bands.map((b) => b.grade.toUpperCase())).size !== bands.length) throw invalid('Each grade can appear only once.');
  if (bands[bands.length - 1].min_total !== 0) throw invalid('The lowest band must start at 0, so every total gets a grade.');
  grading = { ...p, grade_bands: bands };
  return gradingNow();
}

export async function changePassword(p: ChangePasswordPayload): Promise<void> {
  await delay();
  if (!p.current_password) throw invalid('Enter your current password.');
  if (p.new_password.length < 8) throw invalid('The new password must be at least 8 characters.');
  if (p.new_password === p.current_password) throw invalid('The new password must be different from the current one.');
}
