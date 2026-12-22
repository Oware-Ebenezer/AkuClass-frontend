import type { Division } from './index';

// Contract §9.19. Responses embed the subject and teacher; requests send their ids.
// Period structure and clash detection (a teacher booked in two places) are backend-owned.
export type PeriodKind = 'LESSON' | 'BREAK' | 'ASSEMBLY' | 'ACTIVITY';

// Contract §9.24. Times are "HH:mm"; sort_order fixes the order of the school day.
export interface Period { id: string; label: string; kind: PeriodKind; start_time: string; end_time: string; sort_order: number; }
export type PeriodPayload = Omit<Period, 'id'>;

export interface TimetableEntry {
  id: string;
  class_id: string;
  day_of_week: number; // 1 = Monday ... 5 = Friday
  period_id: string;
  subject: { id: string; name: string };
  teacher: { id: string; display_name: string } | null;
  room: string | null;
  conflict: string | null; // user-safe message for a double booking that came from elsewhere: saving one is refused (§10.9)
}

export interface ClassTimetable {
  class: { id: string; name: string; division: Division; student_count: number };
  periods: Period[];
  entries: TimetableEntry[];
}

export interface TimetableEntryPayload { class_id: string; subject_id: string; teacher_id: string; academic_year_id: string; day_of_week: number; period_id: string; room: string | null; }
