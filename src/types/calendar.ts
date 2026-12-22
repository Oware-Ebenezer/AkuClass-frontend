import type { Division } from './index';
import type { Student } from './student';

// docs/api-contract.md §10.17 and §10.21 (v2.0).
export interface YearPayload { name: string; start_date: string; end_date: string; }
export interface TermPayload extends YearPayload { division: Division; sequence: number; }
/** `confirm_records_outside` saves dates that leave out registers or enrollments, after the backend answered RECORDS_OUTSIDE_DATES. */
export type DatesPatch = Partial<YearPayload> & { confirm_records_outside?: boolean };

interface Named { id: string; name: string; }
export interface ClosingCheck {
  missing_results: { class: Named; subject: Named; entered: number; students: number }[];
  not_released: Named[];
}

export type Outcome = 'PROMOTED' | 'REPEATED' | 'COMPLETED' | 'LEFT';

export interface PreparationClass {
  class: Named & { division: Division };
  /** On the roll of the previous year. */
  students: number;
  students_decided: number;
  teaching_confirmed: boolean;
}
export interface Preparation {
  academic_year: Named;
  previous_year: Named | null; // null for a school's first year
  classes: PreparationClass[];
}

export interface OutcomeChoice { outcome: Outcome; next_class: Named | null; }
export interface PreparationStudent {
  student: Pick<Student, 'id' | 'display_name' | 'admission_number'>;
  average: number | null;
  attendance_rate: number | null;
  suggested: OutcomeChoice;
  saved: OutcomeChoice | null;
}
export interface OutcomePayload { student_id: string; outcome: Outcome; next_class_id: string | null; }

/** `active` is false for a teacher who can no longer teach. */
export interface StaffRef { id: string; display_name: string; active: boolean; }
export interface ClassTeaching { class_teacher: StaffRef | null; subjects: { subject: Named; teacher: StaffRef | null }[]; }
export interface TeachingPlan { class_teacher_id: string | null; subjects: { subject_id: string; teacher_id: string | null }[]; }
export interface PreparationTeaching { previous: ClassTeaching; saved: TeachingPlan | null; }
export type TermTeaching = (ClassTeaching & { class: Named })[];
