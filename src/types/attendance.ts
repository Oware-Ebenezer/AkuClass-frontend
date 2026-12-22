import type { AttendanceStatus } from './index';
import type { Gender } from './student';

// PROPOSED shapes. The contract defines the roll call (§10.7) but not every response field, and has
// no endpoint that lists a session's records, so records are assumed embedded in the session.
export interface AttendanceRecord {
  id: string;
  student_id: string;
  admission_number: string;
  display_name: string;
  photo_url: string | null;
  gender: Gender;
  status: AttendanceStatus;
  arrival_time: string | null; // "HH:mm"
  note: string | null;
}

export interface AttendanceSession {
  id: string;
  class_id: string;
  class_name: string;
  date: string; // YYYY-MM-DD
  label: string;
  recorded_by: { id: string; display_name: string } | null;
  submitted_at: string;
  summary: { enrolled: number; present: number; absent: number; late: number; excused: number };
  records: AttendanceRecord[];
}

export interface UpdateRecordPayload { status: AttendanceStatus; arrival_time: string | null; note: string | null; }
// Contract §10.7: the register and its records are saved together, with every student on the roll marked once.
export interface RollCallPayload { class_id: string; date: string; records: (UpdateRecordPayload & { student_id: string })[]; }
