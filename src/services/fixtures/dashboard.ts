import type { DashboardSummary, Division } from '../../types';
import { canSee, needAdmin, scopeNow } from './scope';
import { visibleTeachers } from './teachers';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

// Dev-only data mirroring the approved Stitch screen. Remove once the endpoint is live.
const whole = (): DashboardSummary => ({
  term: { name: canSee('JHS') ? 'Term 1' : 'Semester 1', week: 4, inSession: true },
  students: { total: 842, enrolledThisTerm: 18 },
  teachers: { total: 48, newThisYear: 3 },
  classes: { total: 24, jhs: 12, shs: 12 },
  attendanceToday: {
    date: '2026-10-01', enrolled: 842, present: 796, absent: 24, late: 15, excused: 7, targetPercent: 95,
    jhs: { enrolled: 426, present: 408 }, shs: { enrolled: 416, present: 388 },
  },
  announcements: [
    { id: 'n-1', title: 'Mid-Term Examination Schedule and Timetable Guidelines', category: 'academics', author: 'Academic Office',
      summary: 'Timetable and guidelines for Class Tests & Mid-Term Submissions across all departments.',
      publishedAt: '2026-09-30', audience: 'JHS 1-3 & SHS 1-3' },
    { id: 'n-2', title: 'BECE Registration and Career Guidance Session', category: 'examination', author: 'Academic Office',
      summary: 'Supervisors assigned for Pre-BECE series 1. Hall seatings finalized in the Assembly Complex.',
      publishedAt: '2026-09-28', audience: 'JHS 3 Candidates' },
    { id: 'n-3', title: 'PTA General Meeting: Facilities Levy', category: 'general', author: 'School Administration',
      summary: 'General session regarding academic welfare, laboratory expansion levy, and boarding facilities.',
      publishedAt: '2026-09-25', audience: 'All Stakeholders' },
  ],
  events: [
    { id: 'e1', title: 'Math Department Meeting', startsAt: '2026-10-05T14:00:00', location: 'Staff Common Room' },
    { id: 'e2', title: 'JHS 3 Mock Examination', startsAt: '2026-10-08T08:00:00', location: 'Assembly Hall' },
    { id: 'e3', title: 'PTA General Assembly', startsAt: '2026-10-10T09:00:00', location: 'Main Auditorium' },
    { id: 'e4', title: 'SHS Career Guidance', startsAt: '2026-10-14T13:00:00', location: 'Library Annex' },
  ],
  activity: [
    { id: 'r1', title: 'New student registered', description: 'Kwame Asante admitted to JHS 2A', highlight: 'JHS 2A', occurredAt: ago(10) },
    { id: 'r2', title: 'Attendance updated', description: 'Submitted for SHS 1 General Science', highlight: 'SHS 1 General Science', occurredAt: ago(32) },
    { id: 'r3', title: 'Announcement published', description: 'Continuous Assessment guidelines sent by Academic Office', highlight: 'Academic Office', occurredAt: ago(60) },
    { id: 'r4', title: 'Teacher profile added', description: 'Emmanuel Osei assigned to Mathematics Dept', highlight: 'Mathematics Dept', occurredAt: ago(120) },
  ],
});

// The same day for one division: only what its admin may see (contract §7.5).
const ONE: Record<Division, { students: number; joined: number; absent: number; late: number; excused: number }> = {
  JHS: { students: 426, joined: 10, absent: 9, late: 6, excused: 3 },
  SHS: { students: 416, joined: 8, absent: 15, late: 9, excused: 4 },
};
export function dashboardFixture(): DashboardSummary {
  needAdmin();
  const d = whole();
  const { divisions } = scopeNow();
  if (divisions.length !== 1) return d;
  const [division] = divisions;
  const other = division === 'JHS' ? 'SHS' : 'JHS';
  const { students, joined, ...away } = ONE[division];
  const mine = (...text: string[]) => { const t = text.join(' '); return t.includes(division) || !t.includes(other); };
  return {
    ...d,
    students: { total: students, enrolledThisTerm: joined },
    teachers: { total: visibleTeachers().length, newThisYear: 2 },
    classes: { total: 12, jhs: division === 'JHS' ? 12 : 0, shs: division === 'SHS' ? 12 : 0 },
    attendanceToday: { ...d.attendanceToday, ...away, enrolled: students, present: d.attendanceToday[division === 'JHS' ? 'jhs' : 'shs'].present },
    announcements: d.announcements.filter((a) => mine(a.audience)).map((a) => (a.audience.includes(other) ? { ...a, audience: `${division} 1-3` } : a)),
    events: d.events.filter((e) => mine(e.title)),
    activity: d.activity.filter((a) => mine(a.description)),
  };
}
