import type { Division } from './index';
import type { Gender } from './student';

// PROPOSED shapes: the contract lists class endpoints but not their bodies or query params.
// `class_teacher` is shown by the approved design; the contract has no explicit class-teacher
// concept yet, so it is optional (null = not assigned).
export type ClassStatus = 'ACTIVE' | 'INACTIVE';

export interface ClassListItem {
  id: string;
  name: string;
  division: Division;
  level: string; // e.g. "JHS 2"
  section: string | null; // the group within the level, e.g. "A" or "Business"
  student_count: number;
  class_teacher: { id: string; display_name: string } | null;
  academic_year: string;
  status: ClassStatus;
}

export interface ClassListParams {
  page: number;
  page_size: number;
  search?: string;
  division?: Division;
  status?: ClassStatus;
  academic_year_id?: string;
}

export interface ClassDetail extends ClassListItem {
  attendance_summary?: { rate: number }; // cumulative for the academic year, NOT today's attendance. Left out for a subject teacher (contract §7.6)
}

// Params for GET /classes/{id}/students: only `search` and `gender` are proposed here.
export interface ClassRosterParams { page: number; page_size: number; search?: string; gender?: Gender; }

export interface ClassSubject {
  id: string;
  subject: { id: string; name: string };
  teacher: { id: string; display_name: string; staff_number: string } | null;
  teacher_assignment_id: string | null; // needed to create an assignment (contract §9.12, §10.5)
}

// Contract §10.4: the fields of §9.7. The level is fixed once the class exists. PATCH takes any of the others.
export interface ClassPayload { name: string; level: string; section: string | null; }
export type ClassPatch = Partial<Omit<ClassPayload, 'level'> & { status: ClassStatus }>;
