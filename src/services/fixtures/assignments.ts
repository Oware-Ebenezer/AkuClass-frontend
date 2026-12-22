import type { PaginatedResponse } from '../../types/api';
import type {
  AssignmentCategory, AssignmentDetail, AssignmentListItem, AssignmentListParams, AssignmentStatus, CreateAssignmentPayload,
  AssignmentPatch, GradePayload, SubmissionListParams, SubmissionRow,
} from '../../types/assignment';
import { isLate } from '../../utils/submission';
import { ApiError } from '../apiClient';
import { allClasses } from './classes';
import { bandFor, gradingNow } from './settings';
import { canSeeClass, divisionOfClass, hasSubject, outOfScope, teacherNow } from './scope';
import { studentsFixture } from './students';
import { codeOf } from './subjects';
import { staffCard, subjectsOfClass } from './teachers';

// Dev-only data: 34 assignments built from the class/teacher/subject fixtures, with generated
// submissions. Grading and publish/close changes live in memory.
const CATS: AssignmentCategory[] = ['HOMEWORK', 'CLASSWORK', 'PROJECT', 'CLASS_TEST', 'PRACTICAL'];
const CAT_NAME: Record<AssignmentCategory, string> = { HOMEWORK: 'Homework', CLASSWORK: 'Classwork', PROJECT: 'Project', CLASS_TEST: 'Class Test', PRACTICAL: 'Practical' };
const SCORES = [30, 50, 100];
const DAY = 86_400_000;

interface Base { item: AssignmentListItem; n: number; receivedBase: number; instructions?: string | null; firstDeadline?: string; }
const extra: Base[] = [];
const statusOverride = new Map<string, AssignmentStatus>();
const publishedOverride = new Map<string, string>();
const gradeOverride = new Map<string, { score: number; feedback: string | null }>();
const delay = () => new Promise((r) => setTimeout(r, 200));
const dayAt = (off: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + off); d.setHours(h, m, 0, 0); return d.toISOString(); };
const roster = (classId: string) => studentsFixture.filter((s) => s.class_id === classId && s.status === 'ACTIVE');

let cache: Base[] | null = null;
function load(): Base[] {
  if (!cache) {
    const classes = allClasses;
    const pairs = classes.map((c) => subjectsOfClass(c.id));
    const out: Base[] = [];
    for (let round = 0; out.length < 34 && round < 4; round++) {
      classes.forEach((c, ci) => {
        const p = pairs[ci][round % Math.max(pairs[ci].length, 1)];
        if (!p || out.length >= 34) return;
        const n = out.length + 1;
        const status: AssignmentStatus = n % 12 === 0 ? 'DRAFT' : n % 17 === 5 ? 'CLOSED' : 'PUBLISHED';
        const due = status === 'CLOSED' ? dayAt(-(2 + (n % 5)), 23, 59) : status === 'DRAFT' ? dayAt(7 + (n % 7), 23, 59) : dayAt(n % 10, n % 2 ? 23 : 16, n % 2 ? 59 : 0);
        const total = roster(c.id).length;
        out.push({
          n, receivedBase: status === 'DRAFT' ? 0 : status === 'CLOSED' ? total : Math.round(total * (0.4 + ((n * 7) % 55) / 100)),
          item: {
            id: `a-${n}`, title: `${p.subject.name} ${CAT_NAME[CATS[n % 5]]} ${Math.ceil(n / 5)}`, category: CATS[n % 5], status,
            subject: { id: p.subject.id, name: p.subject.name, code: codeOf(p.subject.name) },
            class: { id: c.id, name: c.name }, teacher: p.teacher ? { id: p.teacher.id, display_name: p.teacher.display_name } : null,
            published_at: status === 'DRAFT' ? null : new Date(new Date(due).getTime() - 7 * DAY).toISOString(), deadline: due,
            max_score: SCORES[n % 3], expected_count: total, received_count: 0,
          },
        });
      });
    }
    cache = out;
  }
  // A teacher reads the work of the subjects they teach now, and what they set before someone else took over (contract §7.6).
  const teacher = teacherNow();
  return [...cache, ...extra].filter(({ item }) => (teacher ? hasSubject(item.class.id, item.subject.id) || item.teacher?.id === teacher.id : canSeeClass(item.class.id)));
}
const notFound = (what: string) => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', `${what} was not found.`);
/** Work this user may change: 404 when hidden, 403 when someone else teaches the subject now. */
function changeable(id: string, what = 'Assignment'): Base {
  const b = load().find((x) => x.item.id === id);
  if (!b) throw notFound(what);
  if (!hasSubject(b.item.class.id, b.item.subject.id)) throw outOfScope('Another teacher now takes this subject, so only they or an admin can change this work.');
  return b;
}

const effective = (b: Base) => ({ status: statusOverride.get(b.item.id) ?? b.item.status, published_at: publishedOverride.get(b.item.id) ?? b.item.published_at });

function rowsFor(b: Base): SubmissionRow[] {
  const { status, published_at } = effective(b);
  if (status === 'DRAFT') return [];
  const students = roster(b.item.class.id);
  const num = (id: string) => Number(id.slice(-5));
  const ordered = [...students].sort((x, y) => ((num(x.id) * 31 + b.n * 17) % 101) - ((num(y.id) * 31 + b.n * 17) % 101));
  const received = Math.min(b.receivedBase, ordered.length);
  const gradedCount = status === 'CLOSED' ? received : Math.floor(received * 0.65);
  const due = new Date(b.firstDeadline ?? b.item.deadline).getTime(); // a later change does not move the work already handed in
  const pub = new Date(published_at ?? b.item.deadline).getTime();
  return ordered.map((s, i): SubmissionRow => {
    const base = { id: `${b.item.id}:${s.id}`, student_id: s.id, admission_number: s.admission_number, display_name: s.display_name, photo_url: s.photo_url };
    if (i >= received) return { ...base, status: 'NOT_SUBMITTED', submitted_at: null, score: null, grade: null, feedback: null };
    const late = i % 9 === 4;
    const submitted_at = new Date(late ? due + (2 + (i % 20)) * 3_600_000 : Math.min(pub + (3 + ((i * 5) % 60)) * 3_600_000, due - 3_600_000)).toISOString();
    const ov = gradeOverride.get(base.id);
    const auto = i < gradedCount ? Math.min(b.item.max_score, Math.round(b.item.max_score * (0.55 + ((num(s.id) * 13 + b.n * 7) % 40) / 100))) : null;
    const score = ov ? ov.score : auto;
    const grade = score === null ? null : bandFor(gradingNow(), (score / b.item.max_score) * 100).grade;
    return { ...base, status: score !== null ? 'GRADED' : new Date(submitted_at) > new Date(b.item.deadline) ? 'LATE' : 'SUBMITTED', submitted_at, score, grade, feedback: ov?.feedback ?? null };
  });
}

function toItem(b: Base): AssignmentListItem {
  const e = effective(b);
  return { ...b.item, ...e, received_count: rowsFor(b).filter((r) => r.status !== 'NOT_SUBMITTED').length };
}

export async function queryAssignments(p: AssignmentListParams): Promise<PaginatedResponse<AssignmentListItem>> {
  await delay();
  const now = Date.now();
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const weekStart = mon.getTime();
  const q = p.search?.trim().toLowerCase();
  const rows = load().map(toItem).filter((a) => {
    const due = new Date(a.deadline).getTime();
    return (!q || [a.title, a.subject.name, a.class.name].some((v) => v.toLowerCase().includes(q))) &&
      (!p.class_id || a.class.id === p.class_id) && (!p.subject_id || a.subject.id === p.subject_id) && (!p.status || a.status === p.status) &&
      (!p.due || (p.due === 'THIS_WEEK' ? due >= weekStart && due < weekStart + 7 * DAY : p.due === 'NEXT_WEEK' ? due >= weekStart + 7 * DAY && due < weekStart + 14 * DAY : due < now));
  }).sort((a, b) => new Date(b.deadline).getTime() - new Date(a.deadline).getTime());
  return {
    success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

export async function assignmentDetail(id: string): Promise<AssignmentDetail> {
  await delay();
  const b = load().find((x) => x.item.id === id);
  if (!b) throw notFound('Assignment');
  const item = toItem(b);
  const rows = rowsFor(b);
  const received = rows.filter((r) => r.status !== 'NOT_SUBMITTED');
  const graded = received.filter((r) => r.status === 'GRADED');
  return {
    ...item, teacher: staffCard(item.teacher?.id), term: divisionOfClass(item.class.id) === 'JHS' ? 'Term 1' : 'Semester 1', academic_year: '2026/2027',
    instructions: b.instructions !== undefined ? b.instructions : `Complete all exercises set in class for ${item.subject.name}. Show your working clearly and submit before the deadline.`,
    attachments: b.n % 4 === 1 ? [{ id: `${id}-f1`, file_id: `file-${id}`, file_name: `${item.subject.name.replace(/\W+/g, '_')}_worksheet.pdf`, file_size: 1_400_000, file_type: 'application/pdf' }] : [],
    summary: {
      expected: item.expected_count, received: received.length, on_time: received.filter((r) => !isLate(r, item.deadline)).length,
      late: received.filter((r) => isLate(r, item.deadline)).length, not_submitted: rows.filter((r) => r.status === 'NOT_SUBMITTED').length,
      graded: graded.length, awaiting_review: received.length - graded.length,
      average_score: graded.length ? Math.round((graded.reduce((a, r) => a + (r.score ?? 0), 0) / graded.length) * 10) / 10 : null,
    },
  };
}

export async function querySubmissions(id: string, p: SubmissionListParams): Promise<PaginatedResponse<SubmissionRow>> {
  await delay();
  const b = load().find((x) => x.item.id === id);
  if (!b) throw notFound('Assignment');
  const q = p.search?.trim().toLowerCase();
  const rows = rowsFor(b).filter((r) =>
    (!q || r.display_name.toLowerCase().includes(q) || r.admission_number.toLowerCase().includes(q)) && (!p.status || r.status === p.status)).sort((a, c) => a.display_name.localeCompare(c.display_name));
  return {
    success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

/** Submitted work without a mark, for the subjects this teacher teaches now. Oldest deadline first. */
export const waitingForMarks = () => load().filter((b) => hasSubject(b.item.class.id, b.item.subject.id))
  .map((b) => ({ item: b.item, waiting: rowsFor(b).filter((r) => r.status === 'SUBMITTED' || r.status === 'LATE').length }))
  .filter((x) => x.waiting > 0).sort((a, b) => a.item.deadline.localeCompare(b.item.deadline));

export async function gradeSubmission(submissionId: string, payload: GradePayload): Promise<SubmissionRow> {
  await delay();
  const [aid] = submissionId.split(':');
  const b = changeable(aid, 'Submission');
  const row = rowsFor(b).find((r) => r.id === submissionId);
  if (!row) throw notFound('Submission');
  if (row.status === 'NOT_SUBMITTED') throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'This learner has not submitted yet.');
  if (!(payload.score >= 0 && payload.score <= b.item.max_score)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `Score must be between 0 and ${b.item.max_score}.`);
  gradeOverride.set(submissionId, payload);
  return rowsFor(b).find((r) => r.id === submissionId)!;
}

export async function addAssignment(p: CreateAssignmentPayload): Promise<AssignmentListItem> {
  await delay();
  if (!p.title.trim()) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'A title is required.');
  const [teacherId, classId, subjectId] = p.teacher_assignment_id.split(':');
  const cls = allClasses.find((c) => c.id === classId && canSeeClass(c.id));
  const pair = subjectsOfClass(classId).find((x) => x.subject.id === subjectId && x.teacher?.id === teacherId);
  if (!cls || !pair) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose a class and one of its subjects.');
  if (teacherNow() && teacherNow()?.id !== teacherId) throw outOfScope('You can set work only for the subjects you teach.');
  const n = 100 + extra.length + 1;
  const item: AssignmentListItem = {
    id: `a-${n}`, title: p.title.trim(), category: p.category, status: 'DRAFT', subject: { id: subjectId, name: pair.subject.name, code: codeOf(pair.subject.name) },
    class: { id: cls.id, name: cls.name }, teacher: pair.teacher ? { id: pair.teacher.id, display_name: pair.teacher.display_name } : null,
    published_at: null, deadline: p.deadline, max_score: p.max_score, expected_count: roster(cls.id).length, received_count: 0,
  };
  extra.push({ item, n, receivedBase: 0, instructions: p.instructions });
  return item;
}

export async function setStatus(id: string, status: 'PUBLISHED' | 'CLOSED'): Promise<void> {
  await delay();
  const b = changeable(id);
  const current = effective(b).status;
  if (status === 'PUBLISHED' && current !== 'DRAFT') throw new ApiError('conflict', 409, 'CONFLICT', 'Only a draft can be published.');
  if (status === 'CLOSED' && current !== 'PUBLISHED') throw new ApiError('conflict', 409, 'CONFLICT', 'Only a published assignment can be closed.');
  statusOverride.set(id, status);
  if (status === 'PUBLISHED') publishedOverride.set(id, new Date().toISOString());
}

export async function patchAssignment(id: string, p: AssignmentPatch): Promise<void> {
  await delay();
  const b = changeable(id);
  if (effective(b).status === 'CLOSED') throw new ApiError('conflict', 409, 'CONFLICT', 'A closed assignment can no longer be changed.');
  if (p.max_score !== undefined && p.max_score !== b.item.max_score && rowsFor(b).some((r) => r.status === 'GRADED'))
    throw new ApiError('conflict', 409, 'CONFLICT', 'The maximum score cannot change once work has been graded.', [{ field: 'max_score', code: 'INVALID', message: 'Work has already been graded out of this score.' }]);
  b.firstDeadline ??= b.item.deadline;
  const { instructions, ...item } = p;
  Object.assign(b.item, item);
  if (instructions !== undefined) b.instructions = instructions;
}
