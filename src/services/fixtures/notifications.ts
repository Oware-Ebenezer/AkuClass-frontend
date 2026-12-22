import type { PaginatedResponse } from '../../types/api';
import type { Notification, NotificationListParams } from '../../types/notification';
import { ApiError } from '../apiClient';
import { myAnnouncements, queryAnnouncements } from './announcements';
import { queryAssignments } from './assignments';
import { hasWholeClass, scopeNow, teacherNow } from './scope';
import { takeWaiting } from './outbox';
import { visibleStudents } from './students';
import { visibleTeachers } from './teachers';

// Dev-only data. Every notification points at a record that exists in the other fixtures, so its
// link opens a real page. Read state lives in memory.
const delay = () => new Promise((r) => setTimeout(r, 200));
const HOUR = 3_600_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();

const stores = new Map<string, Notification[]>(); // one list per sample admin's scope, and per teacher

async function init(): Promise<Notification[]> {
  const { key } = scopeNow();
  const teacher = teacherNow();
  const store = stores.get(key);
  if (store) { store.unshift(...(teacher ? takeWaiting(teacher.id) : [])); return store; }
  const announcements = (await (teacher ? myAnnouncements : queryAnnouncements)({ page: 1, page_size: 8 })).data;
  const assignments = (await queryAssignments({ page: 1, page_size: 12 })).data;
  const students = visibleStudents().filter((s) => s.status === 'ACTIVE').slice(0, 6);
  const teachers = teacher ? [] : visibleTeachers().slice(0, 4);

  const items: Omit<Notification, 'id'>[] = [];
  assignments.slice(0, 8).forEach((a, i) => {
    if (!students.length) return;
    const student = visibleStudents().filter((s) => s.class_name === a.class.name)[i] ?? students[i % students.length];
    items.push(i % 2 === 0
      ? { type: 'ASSIGNMENT_SUBMITTED', title: `Submission received: ${a.title}`, message: `${student.display_name} (${a.class.name}) submitted work for ${a.title}.`, reference_type: 'ASSIGNMENT', reference_id: a.id, read_at: null, created_at: ago(0.3 + i * 1.7) }
      : { type: 'ASSIGNMENT_DUE', title: `Due soon: ${a.title}`, message: `${a.title} for ${a.class.name} closes ${new Date(a.deadline).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}.`, reference_type: 'ASSIGNMENT', reference_id: a.id, read_at: null, created_at: ago(2 + i * 6) });
  });
  announcements.forEach((n, i) => items.push({
    type: 'ANNOUNCEMENT_PUBLISHED', title: `New announcement: ${n.title}`, message: `${n.author.display_name} published “${n.title}”.`,
    reference_type: 'ANNOUNCEMENT', reference_id: n.id, read_at: null, created_at: ago(1 + i * 11),
  }));
  students.filter((s) => s.class_id && hasWholeClass(s.class_id)).slice(0, 4).forEach((s, i) => items.push({
    type: 'STUDENT_ABSENT', title: `Absent three days running: ${s.display_name}`, message: `${s.display_name} (${s.class_name}) has been marked absent for three school days in a row.`,
    reference_type: 'STUDENT', reference_id: s.id, read_at: null, created_at: ago(5 + i * 19),
  }));
  teachers.forEach((t, i) => items.push({
    type: 'TIMETABLE_CLASH', title: `Timetable clash: ${t.display_name}`, message: `${t.display_name} is scheduled in two classes at the same time. Open their profile to see the week.`,
    reference_type: 'TEACHER', reference_id: t.id, read_at: null, created_at: ago(9 + i * 23),
  }));
  items.push({ type: 'SYSTEM', title: 'Welcome to AkuClass', message: teacher ? 'Your account is ready.' : 'Your school account is ready. Add classes and teachers to get started.', reference_type: null, reference_id: null, read_at: null, created_at: ago(24 * 9) });

  const built = items
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((n, i) => ({ ...n, id: `ntf-${i + 1}`, read_at: i < 6 ? null : new Date(new Date(n.created_at).getTime() + HOUR).toISOString() }));
  if (teacher) built.unshift(...takeWaiting(teacher.id));
  stores.set(key, built);
  return built;
}

export async function queryNotifications(p: NotificationListParams): Promise<PaginatedResponse<Notification>> {
  await delay();
  const rows = (await init()).filter((n) => !p.unread_only || !n.read_at);
  const start = (p.page - 1) * p.page_size;
  return {
    success: true, data: rows.slice(start, start + p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

export async function unreadCount(): Promise<number> {
  return (await init()).filter((n) => !n.read_at).length;
}

export async function markRead(id: string): Promise<void> {
  await delay();
  const n = (await init()).find((x) => x.id === id);
  if (!n) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Notification was not found.');
  n.read_at ??= new Date().toISOString();
}

export async function markAllRead(): Promise<void> {
  await delay();
  const now = new Date().toISOString();
  (await init()).forEach((n) => { n.read_at ??= now; });
}
