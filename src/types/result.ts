// PROPOSED shapes: the contract lists result endpoints without bodies or query params.
// Weights, maximums, totals and grades are decided by the backend; the UI only displays them.
export type ResultEntryFilter = 'ENTERED' | 'PENDING';

export interface ResultContext { academic_year_id: string; term_id: string; class_id: string; subject_id: string; }
export interface ResultListParams extends ResultContext { page: number; page_size: number; search?: string; entry?: ResultEntryFilter; }

export interface ResultRow {
  student_id: string;
  admission_number: string;
  display_name: string;
  photo_url: string | null;
  result_id: string | null; // null = nothing entered yet
  class_score: number | null;
  class_score_max: number;
  exam_score: number | null;
  exam_score_max: number;
  total: number | null;
  total_max: number;
  grade: string | null;
  grade_label: string | null;
  remark: string | null; // teacher's remark
  corrected: boolean; // changed after its term closed (contract §10.8)
}

export interface ResultsSummary {
  expected: number;
  entered: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  total_max: number;
  released_at: string | null; // contract §10.8: when this class's results for the term were released
  distribution: { grade: string; count: number }[];
}

/** `reason` is needed once the term is closed, and only an admin can send it (contract §9.18). */
export interface SaveResultPayload { class_score: number; exam_score: number; remark: string | null; reason?: string; }

// Contract §9.31. The old values are null when a missing result was entered.
export interface ResultCorrection {
  id: string;
  old_class_score: number | null;
  new_class_score: number;
  old_exam_score: number | null;
  new_exam_score: number;
  old_remark: string | null;
  new_remark: string | null;
  reason: string;
  corrected_by: { id: string; display_name: string } | null;
  corrected_at: string;
}
