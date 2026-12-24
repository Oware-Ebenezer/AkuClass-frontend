import type { Attachment } from './file';
// PROPOSED shapes: the contract lists assignment endpoints without bodies or query params.
export type AssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type AssignmentCategory = 'HOMEWORK' | 'CLASSWORK' | 'PROJECT' | 'CLASS_TEST' | 'PRACTICAL';
// Contract §9.14. NOT_SUBMITTED appears only in lists, for students on the roll with no submission.
// Grading replaces SUBMITTED or LATE with GRADED, so lateness then comes from the deadline (utils/submission.ts).
export type SubmissionStatus = 'SUBMITTED' | 'LATE' | 'GRADED' | 'NOT_SUBMITTED';
export type DueFilter = 'THIS_WEEK' | 'NEXT_WEEK' | 'PAST_DUE';

export interface AssignmentListItem {
  id: string;
  title: string;
  category: AssignmentCategory;
  status: AssignmentStatus;
  subject: { id: string; name: string; code: string | null };
  class: { id: string; name: string };
  teacher: { id: string; display_name: string } | null;
  published_at: string | null;
  deadline: string;
  max_score: number;
  expected_count: number; // learners on the class roll
  received_count: number; // submitted on time or late
}

export interface AssignmentListParams {
  page: number;
  page_size: number;
  search?: string; // title, subject or class
  class_id?: string;
  subject_id?: string;
  status?: AssignmentStatus;
  due?: DueFilter;
}


export interface AssignmentSummary {
  expected: number;
  received: number;
  on_time: number;
  late: number;
  not_submitted: number;
  graded: number;
  awaiting_review: number;
  average_score: number | null;
}

export interface AssignmentDetail extends Omit<AssignmentListItem, 'teacher'> {
  teacher: { id: string; display_name: string; staff_number: string } | null;
  instructions: string | null;
  term: string;
  academic_year: string;
  attachments: Attachment[];
  summary: AssignmentSummary;
}

export interface SubmissionRow {
  id: string;
  student_id: string;
  admission_number: string;
  display_name: string;
  photo_url: string | null;
  status: SubmissionStatus;
  submitted_at: string | null;
  score: number | null;
  grade: string | null; // set by the backend from the score
  feedback: string | null;
}

export interface SubmissionListParams { page: number; page_size: number; search?: string; status?: SubmissionStatus; }
export interface GradePayload { score: number; feedback: string | null; }
export interface CreateAssignmentPayload {
  title: string;
  teacher_assignment_id: string;
  category: AssignmentCategory;
  max_score: number;
  instructions: string | null;
  deadline: string; // ISO-8601
}
/** The class, subject and teacher stay as they were set. */
export type AssignmentPatch = Partial<Omit<CreateAssignmentPayload, 'teacher_assignment_id'>>;
