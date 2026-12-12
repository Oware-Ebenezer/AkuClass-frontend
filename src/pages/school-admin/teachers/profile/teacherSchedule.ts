import { getClassTimetable } from '../../../../services/timetableService';
import type { TeacherDetail } from '../../../../types/teacher';
import type { Period, TimetableEntry } from '../../../../types/timetable';

export interface TeacherSchedule { periods: Period[]; lessons: (TimetableEntry & { class_name: string })[]; }

/**
 * A teacher's week, built from the timetables of the classes they teach (the contract's
 * GET /classes/{id}/timetable). Periods are merged across those classes.
 */
export async function loadTeacherSchedule(teacher: TeacherDetail): Promise<TeacherSchedule> {
  const timetables = await Promise.all(teacher.classes.map((c) => getClassTimetable(c.id)));
  const periods = new Map<string, Period>();
  const lessons: TeacherSchedule['lessons'] = [];
  for (const t of timetables) {
    t.periods.forEach((p) => periods.set(p.id, p));
    t.entries.filter((e) => e.teacher?.id === teacher.id).forEach((e) => lessons.push({ ...e, class_name: t.class.name }));
  }
  return { periods: [...periods.values()].sort((a, b) => a.start.localeCompare(b.start)), lessons };
}
