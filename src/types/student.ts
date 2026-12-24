import type { AcademicYearStatus } from './academicYear';
import type { AccountStatus, Division, SignInAccount } from './index';
import type { Outcome } from './calendar';

// Field names below are PROPOSED (snake_case like the contract's pagination object).
// The contract does not yet define student response bodies: confirm against /openapi.json.
export type Gender = 'FEMALE' | 'MALE';

// On the roll of a class where the reader is only a subject teacher, `email`, `attendance_rate` and `status` are left out (contract §7.6).
export interface Student {
  id: string;
  admission_number: string;
  display_name: string;
  email: string | null;
  photo_url: string | null;
  division: Division; // of the latest enrollment
  class_id: string | null; // null until an admin places the student in the active year (contract §9.8)
  class_name: string | null;
  gender: Gender;
  attendance_rate: number | null; // cumulative, NOT today's attendance; null while no register was taken
  status: AccountStatus;
  last_year?: { class_name: string; outcome: Outcome | null } | null; // on a class roll only (contract §10.4)
}

export interface StudentListParams {
  page: number;
  page_size: number;
  search?: string;
  division?: Division;
  class_id?: string;
  status?: AccountStatus;
  academic_year_id?: string;
  moved_on?: boolean; // students who left the admin's division for the other one (contract §10.4)
}

export interface StudentSummary {
  total: number;
  jhs: number;
  shs: number;
  enrolled_this_term: number;
  average_attendance: number | null; // both null while no register was taken
  attendance_change: number | null;
}

export interface SchoolClass { id: string; name: string; division: Division; }

// GET /students/{id}/academic-record (contract §10.2.2): one year, by term.
export interface RecordResult {
  result_id: string;
  subject: { id: string; name: string };
  class_score: number | null;
  class_score_max: number;
  exam_score: number | null;
  exam_score_max: number;
  total: number | null;
  grade: string | null;
  grade_label: string | null;
  remark: string | null;
}
export interface RecordAttendance { sessions: number; present: number; absent: number; late: number; excused: number; rate: number; }
export interface TermRecord {
  term: { id: string; name: string; status: AcademicYearStatus };
  results: RecordResult[];
  attendance: RecordAttendance | null; // null when no register was taken
}
export interface AcademicRecord {
  academic_year: { id: string; name: string };
  class: { id: string; name: string; division: Division };
  terms: TermRecord[];
}

export interface EnrollmentRecord {
  id: string;
  academic_year_id: string;
  academic_year: string;
  class_name: string;
  division: Division;
  class_teacher: string | null;
  start_date: string;
  end_date: string | null; // null while the student is in this class
  is_current: boolean;
  outcome: Outcome | null;
}

export interface StudentDetail extends Student {
  date_of_birth: string;
  admission_date: string;
  academic_year: string;
  // Contract §9.3. `email` is '' or null for a student without one.
  first_name: string;
  other_names: string | null;
  last_name: string;
  phone: string | null;
  address: string | null;
  guardian_name: string;
  guardian_relationship: string | null;
  guardian_phone: string;
  guardian_email: string | null;
  guardian_address: string | null;
  enrollment_history: EnrollmentRecord[];
}

// docs/api-contract.md §10.2.1 (v1.2): registers the student and their first enrollment in one call.
export interface StudentCreatePayload {
  first_name: string;
  other_names: string | null;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  admission_number: string;
  admission_date: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  photo_file_id: string | null;
  guardian_name: string;
  guardian_relationship: string | null;
  guardian_phone: string;
  guardian_email: string | null;
  guardian_address: string | null;
  enrollment: { class_id: string; academic_year_id: string };
}

// Only the parts the form uses; `student` is the full student record (§10.2.1).
export interface StudentCreateResult {
  student: { id: string; admission_number: string; display_name: string; class: { id: string; name: string } };
  account: SignInAccount;
}

/** PATCH /students/{id} takes any of these. The class changes through enrollments, never here (§9.8). */
export type StudentPatch = Partial<Omit<StudentCreatePayload, 'enrollment'>>;
