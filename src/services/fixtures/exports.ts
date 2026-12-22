import { AUDIENCE_LABEL } from '../../constants/announcement';
import { ApiError } from '../apiClient';
import { queryAnnouncements } from './announcements';
import { queryAssignments, querySubmissions } from './assignments';
import { sessionById } from './attendance';
import { queryClasses } from './classes';
import { queryResults } from './results';
import { needAdmin } from './scope';
import { queryStudents } from './students';
import { querySubjects } from './subjects';
import { queryTeachers } from './teachers';

// Dev-only stand-in for GET /{resource}/export (contract §10.16).
type Cell = string | number | null | undefined;
const PHONE = /^\+\d+$/;
/** Quotes a cell, and stops a spreadsheet from running text that starts like a formula. Phone numbers are safe as they are. */
export function csvCell(v: Cell): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !PHONE.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
// The byte order mark makes Excel read names such as "Nkɛtia" correctly.
const csv = (headers: string[], rows: Cell[][]) => new Blob(['\uFEFF', [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'), '\r\n'], { type: 'text/csv' });

export async function csvFor(path: string, filters: object): Promise<Blob> {
  // The filters come from the matching list, so each query gets the ones it knows.
  const all = { ...filters, page: 1, page_size: 100_000 };
  const [, resource, id, sessionId] = path.split('/').map(decodeURIComponent);
  // A teacher exports registers, submissions and results only (contract §7.6).
  if (!['attendance', 'results'].includes(resource) && !(resource === 'assignments' && id)) needAdmin();
  switch (resource) {
    case 'students':
      return csv(['Admission No.', 'Name', 'Gender', 'Division', 'Class', 'Email', 'Attendance %', 'Status'],
        (await queryStudents(all)).data.map((s) => [s.admission_number, s.display_name, s.gender, s.division, s.class_name, s.email, s.attendance_rate, s.status]));
    case 'teachers':
      return csv(['Staff No.', 'Name', 'Email', 'Phone', 'Level', 'Subjects', 'Classes', 'Status'],
        (await queryTeachers(all)).data.map((t) => [t.staff_number, t.display_name, t.email, t.phone, t.level, t.subjects.join('; '), t.classes.map((c) => c.name).join('; '), t.status]));
    case 'classes':
      return csv(['Class', 'Level', 'Section', 'Division', 'Class Teacher', 'Students', 'Academic Year', 'Status'],
        (await queryClasses(all)).data.map((c) => [c.name, c.level, c.section, c.division, c.class_teacher?.display_name, c.student_count, c.academic_year, c.status]));
    case 'subjects':
      return csv(['Code', 'Subject', 'Level', 'Category', 'Classes', 'Status'],
        (await querySubjects(all)).data.map((s) => [s.code, s.name, s.level, s.category, s.class_count, s.status]));
    case 'announcements':
      return csv(['Title', 'Audience', 'Author', 'Status', 'Created', 'Published'],
        (await queryAnnouncements(all)).data.map((a) => [a.title, a.audiences.map((x) => AUDIENCE_LABEL[x.audience_type]).join('; '), a.author.display_name, a.status, a.created_at, a.published_at]));
    case 'assignments':
      if (id) return csv(['Admission No.', 'Name', 'Submission', 'Submitted', 'Score', 'Grade', 'Feedback'],
        (await querySubmissions(id, all)).data.map((r) => [r.admission_number, r.display_name, r.status, r.submitted_at, r.score, r.grade, r.feedback]));
      return csv(['Title', 'Category', 'Subject', 'Class', 'Teacher', 'Status', 'Deadline', 'Maximum Score', 'Received', 'Expected'],
        (await queryAssignments(all)).data.map((a) => [a.title, a.category, a.subject.name, a.class.name, a.teacher?.display_name, a.status, a.deadline, a.max_score, a.received_count, a.expected_count]));
    case 'results':
      return csv(['Admission No.', 'Name', 'Class Score', 'Exam Score', 'Total', 'Grade', 'Remark'],
        (await queryResults(all as unknown as Parameters<typeof queryResults>[0])).data.map((r) => [r.admission_number, r.display_name, r.class_score, r.exam_score, r.total, r.grade, r.remark]));
    case 'attendance':
      return csv(['Date', 'Class', 'Admission No.', 'Name', 'Status', 'Arrival Time', 'Note'],
        await sessionById(sessionId).then((s) => s.records.map((r) => [s.date, s.class_name, r.admission_number, r.display_name, r.status, r.arrival_time, r.note])));
  }
  throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND');
}
