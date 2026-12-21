import type { AccountStatus } from './index';

// Field names below are PROPOSED (snake_case like the contract's pagination object).
// The contract does not yet define student response bodies: confirm against /openapi.json.
export type SchoolSection = 'JHS' | 'SHS';
export type Gender = 'FEMALE' | 'MALE';

export interface Student {
  id: string;
  student_number: string;
  full_name: string;
  email: string;
  photo_url: string | null;
  school_section: SchoolSection;
  class_id: string;
  class_name: string;
  gender: Gender;
  attendance_rate: number; // cumulative, NOT today's attendance
  status: AccountStatus;
}

export interface StudentListParams {
  page: number;
  page_size: number;
  search?: string;
  school_section?: SchoolSection;
  class_id?: string;
  status?: AccountStatus;
  academic_year_id?: string;
}

export interface StudentSummary {
  total: number;
  jhs: number;
  shs: number;
  enrolled_this_term: number;
  average_attendance: number;
  attendance_change: number;
}

export interface SchoolClass { id: string; name: string; school_section: SchoolSection; }

export interface StudentResult { id: string; subject: string; score: number; grade: string; remark: string; term: string; }

export interface EnrollmentRecord {
  id: string;
  academic_year: string;
  class_name: string;
  school_section: SchoolSection;
  class_teacher: string;
  period: string;
  is_current: boolean;
}

export interface StudentDetail extends Student {
  date_of_birth: string;
  admission_date: string;
  academic_year: string;
  student_contact: { phone: string; email: string };
  guardian: { name: string; relationship: string; phone: string; email: string; address: string };
  attendance_summary: { rate: number; target_percent: number; present: number; absent: number; late: number; excused: number };
  recent_results: StudentResult[];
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
  account: StudentAccount;
}

/** Sign-in details. The temporary password is returned once and never again (§6.9). */
export interface StudentAccount { username: string; temporary_password: string; }
