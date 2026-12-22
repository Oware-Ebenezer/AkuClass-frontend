export interface NavItem { label: string; path: string; icon: string; }

export const SCHOOL_ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', path: '/app/dashboard', icon: 'dashboard' },
  { label: 'Students', path: '/app/students', icon: 'school' },
  { label: 'Teachers', path: '/app/teachers', icon: 'person_apron' },
  { label: 'Classes', path: '/app/classes', icon: 'meeting_room' },
  { label: 'Subjects', path: '/app/subjects', icon: 'menu_book' },
  { label: 'Assignments', path: '/app/assignments', icon: 'assignment' },
  { label: 'Attendance', path: '/app/attendance', icon: 'fact_check' },
  { label: 'Results', path: '/app/results', icon: 'grade' },
  { label: 'Timetable', path: '/app/timetable', icon: 'schedule' },
  { label: 'Academic Calendar', path: '/app/calendar', icon: 'calendar_month' },
  { label: 'Announcements', path: '/app/announcements', icon: 'campaign' },
  { label: 'Notifications', path: '/app/notifications', icon: 'notifications' },
  { label: 'Settings', path: '/app/settings', icon: 'settings' },
];

// Contract §7.1.
export const SUPER_ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', path: '/platform/dashboard', icon: 'dashboard' },
  { label: 'Schools', path: '/platform/schools', icon: 'apartment' },
  { label: 'Audit Log', path: '/platform/audit-log', icon: 'history' },
  { label: 'Settings', path: '/platform/settings', icon: 'settings' },
];

// Contract §7.6: no student, teacher or subject lists.
export const TEACHER_NAV: NavItem[] = SCHOOL_ADMIN_NAV
  .filter((i) => !['Students', 'Teachers', 'Subjects', 'Academic Calendar'].includes(i.label))
  .map((i) => (i.label === 'Classes' || i.label === 'Timetable' ? { ...i, label: `My ${i.label}` } : i));
