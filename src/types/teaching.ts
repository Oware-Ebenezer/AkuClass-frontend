import type { Division } from './index';
import type { ClassTimetable, TimetableEntry } from './timetable';

// GET /me/classes (contract §10.4): a teacher's classes in the active year, and their role in each (§7.6).
export interface MyClass {
  class: { id: string; name: string; division: Division; student_count: number };
  is_class_teacher: boolean;
  subjects: { class_subject_id: string; teacher_assignment_id: string; subject: { id: string; name: string } }[];
}

interface Named { id: string; name: string; }

// GET /me/timetable (contract §10.9).
export type MyLesson = TimetableEntry & { class: Named };
export interface MyTimetable { periods: ClassTimetable['periods']; entries: MyLesson[]; }

// GET /dashboard/teacher (contract §10.12).
export interface TeacherDashboard {
  date: string;
  lessons: { period: { id: string; label: string; start_time: string; end_time: string }; class: Named; subject: Named; room: string | null }[];
  roll_calls: { class: Named; session_id: string | null }[];
  to_mark: { total: number; assignments: { id: string; title: string; class: Named; subject: Named; waiting: number; deadline: string }[] };
  results: { class: Named; subject: Named; term: Named; entered: number; students: number; released: boolean }[];
}
