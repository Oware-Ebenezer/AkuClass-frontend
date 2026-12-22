import type { Division } from '../../types';
import type { MyClass, MyTimetable, TeacherDashboard } from '../../types/teaching';
import { todayIso } from '../../utils/format';
import { ApiError } from '../apiClient';
import { activeTerm, activeYear } from './calendarStore';
import { waitingForMarks } from './assignments';
import { findSession } from './attendance';
import { allClasses } from './classes';
import { periodsNow } from './periods';
import { resultsSummary } from './results';
import { divisionOfClass, scopeNow, teacherNow } from './scope';
import { studentsFixture } from './students';
import { subjectsOfClass } from './teachers';
import { lessonsNow } from './timetable';

// Dev-only stand-in for what only a teacher asks for (contract §7.6, §10.4, §10.9, §10.12).
const delay = () => new Promise((r) => setTimeout(r, 200));
function needTeacher() {
  const me = teacherNow();
  if (!me) throw new ApiError('forbidden', 403, 'FORBIDDEN');
  return me;
}

export const divisionsTaught = (): Division[] => scopeNow().divisions;

export async function myClasses(): Promise<MyClass[]> {
  await delay();
  const me = needTeacher();
  return me.classes.map(({ class_id, is_class_teacher }) => {
    const { id, name, division } = allClasses.find((c) => c.id === class_id)!;
    return {
      class: { id, name, division, student_count: studentsFixture.filter((s) => s.class_id === id).length }, is_class_teacher,
      subjects: subjectsOfClass(id).filter((s) => s.teacher?.id === me.id).map((s) => ({ class_subject_id: s.id, teacher_assignment_id: s.teacher_assignment_id!, subject: s.subject })),
    };
  });
}

export async function myTimetable(): Promise<MyTimetable> {
  await delay();
  needTeacher();
  return { periods: periodsNow(), entries: lessonsNow() };
}

export async function teacherDashboard(): Promise<TeacherDashboard> {
  const mine = await myClasses();
  const date = todayIso();
  const today = lessonsNow().filter((l) => l.day_of_week === new Date(`${date}T00:00:00`).getDay());
  const waiting = waitingForMarks();
  const named = ({ id, name }: { id: string; name: string }) => ({ id, name });
  return {
    date,
    lessons: periodsNow().flatMap((p) => today.filter((l) => l.period_id === p.id).map((l) => ({
      period: { id: p.id, label: p.label, start_time: p.start_time, end_time: p.end_time }, class: l.class, subject: l.subject, room: l.room,
    }))),
    roll_calls: await Promise.all(mine.filter((c) => c.is_class_teacher).map(async (c) => ({
      class: named(c.class), session_id: (await findSession({ class_id: c.class.id, date }))?.id ?? null,
    }))),
    to_mark: {
      total: waiting.reduce((sum, w) => sum + w.waiting, 0),
      assignments: waiting.slice(0, 5).map(({ item, waiting: n }) => ({ id: item.id, title: item.title, class: item.class, subject: named(item.subject), waiting: n, deadline: item.deadline })),
    },
    results: (await Promise.all(mine.flatMap((c) => c.subjects.map(async ({ subject }) => {
      const term = activeTerm(divisionOfClass(c.class.id));
      if (!term) return [];
      const s = await resultsSummary({ academic_year_id: activeYear()!.id, term_id: term.id, class_id: c.class.id, subject_id: subject.id });
      return [{ class: named(c.class), subject, term: named(term), entered: s.entered, students: s.expected, released: s.released_at !== null }];
    })))).flat(),
  };
}
