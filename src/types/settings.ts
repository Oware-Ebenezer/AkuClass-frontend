// Grading settings, per school (contract §9.27). Weights are percentages that sum to 100.
export interface GradeBand { min_total: number; grade: string; label: string; }

export interface GradingSettings {
  class_score_max: number;
  exam_score_max: number;
  class_score_weight: number;
  exam_score_weight: number;
  grade_bands: GradeBand[]; // ordered from the highest min_total down
}

// Contract §6.6 (v1.2). The new password needs at least 8 characters.
export interface ChangePasswordPayload { current_password: string; new_password: string; }
