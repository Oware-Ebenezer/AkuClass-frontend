import type { FieldError, PaginatedResponse } from '../../types/api';
import type { Division } from '../../types';
import type { ClassSubject } from '../../types/class';
import type { CreateSubjectPayload, SubjectCategory, SubjectDetail, SubjectLevel, SubjectListItem, SubjectListParams, SubjectPatch } from '../../types/subject';
import { ApiError } from '../apiClient';
import { allClasses } from './classes';
import { classesFixture } from './students';
import { canSee, canSeeClass, divisionOfClass, needAdmin, outOfScope, scopeNow } from './scope';
import { JHS_SUBJECTS, SHS_SUBJECTS, classSubjectLinks, slug, subjectsFixture, toClassSubject, visibleTeachers } from './teachers';

// Dev-only data. Class allocations and teachers are derived from the teacher fixtures,
// so this screen agrees with the Class Details and Teacher Profile screens.
const META: Record<string, { code: string; category: SubjectCategory }> = {
  'Mathematics': { code: 'MAT', category: 'CORE' }, 'English Language': { code: 'ENG', category: 'CORE' },
  'Integrated Science': { code: 'SCI', category: 'CORE' }, 'Social Studies': { code: 'SOC', category: 'CORE' },
  'ICT': { code: 'ICT', category: 'CORE' }, 'Basic Design & Tech (BDT)': { code: 'BDT', category: 'CORE' },
  'Ghanaian Language (Twi)': { code: 'TWI', category: 'CORE' }, 'French': { code: 'FRE', category: 'CORE' },
  'Religious & Moral Education': { code: 'RME', category: 'CORE' }, 'Creative Arts': { code: 'CRA', category: 'CORE' },
  'Core Mathematics': { code: 'C-MAT', category: 'CORE' }, 'Physics': { code: 'PHY', category: 'SCIENCE' },
  'Chemistry': { code: 'CHE', category: 'SCIENCE' }, 'Biology': { code: 'BIO', category: 'SCIENCE' },
  'Economics': { code: 'ECO', category: 'BUSINESS' }, 'Government': { code: 'GOV', category: 'GENERAL_ARTS' },
  'Literature in English': { code: 'LIT', category: 'GENERAL_ARTS' }, 'Business Management': { code: 'BUS', category: 'BUSINESS' },
  'Elective Mathematics': { code: 'E-MAT', category: 'SCIENCE' },
};
export const codeOf = (name: string) => items.find((s) => s.name === name)?.code ?? '';
const INACTIVE = new Set(['French', 'Elective Mathematics']);
const delay = () => new Promise((r) => setTimeout(r, 200));

const items: SubjectListItem[] = subjectsFixture.map((s): SubjectListItem => {
  const jhs = JHS_SUBJECTS.includes(s.name);
  const shs = SHS_SUBJECTS.includes(s.name);
  return { ...s, ...META[s.name], level: jhs && shs ? 'BOTH' : jhs ? 'JHS' : 'SHS', description: null, class_count: 0, status: INACTIVE.has(s.name) ? 'INACTIVE' : 'ACTIVE' };
});

/** The classes and teachers of a subject that this admin may see. */
function relations(subjectId: string) {
  const links = classSubjectLinks().filter((l) => l.subject.id === subjectId && canSeeClass(l.class_id));
  const ids = new Set(links.map((l) => l.teacher_id));
  return { teachers: visibleTeachers().filter((t) => ids.has(t.id)), classIds: [...new Set(links.map((l) => l.class_id))] };
}
const all = () => items.map((s) => ({ ...s, class_count: relations(s.id).classIds.length }));

// The subjects of the admin's divisions, and those of level BOTH. A school with one division has no level BOTH.
function visible(): SubjectListItem[] {
  const { school } = scopeNow();
  return all().filter((s) => s.level === 'BOTH' || canSee(s.level))
    .map((s) => (s.level === 'BOTH' && school.length === 1 ? { ...s, level: school[0] } : s));
}

export async function querySubjects(p: SubjectListParams): Promise<PaginatedResponse<SubjectListItem>> {
  await delay();
  needAdmin();
  const q = p.search?.trim().toLowerCase();
  const rows = visible().filter((s) =>
    (!q || [s.name, s.code, s.description ?? ''].some((v) => v.toLowerCase().includes(q))) &&
    (!p.level || s.level === p.level) && (!p.category || s.category === p.category) && (!p.status || s.status === p.status));
  return {
    success: true,
    data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

export async function subjectDetail(id: string): Promise<SubjectDetail> {
  await delay();
  needAdmin();
  const s = visible().find((x) => x.id === id);
  if (!s) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Subject was not found.');
  const { teachers, classIds } = relations(s.id);
  return {
    ...s,
    classes: classIds.map((cid) => ({ id: cid, name: classesFixture.find((c) => c.id === cid)?.name ?? cid })),
    teachers: teachers.map((t) => ({ id: t.id, display_name: t.display_name, staff_number: t.staff_number })),
  };
}

function needLevel(level: SubjectLevel) {
  needAdmin();
  const { divisions, managesSchool, school } = scopeNow();
  if (level === 'BOTH' ? !managesSchool || school.length === 1 : !divisions.includes(level)) throw outOfScope('You can add or change subjects only for the division you manage.');
}
function refuseTaken(p: SubjectPatch, id?: string) {
  const others = items.filter((s) => s.id !== id);
  const taken: FieldError[] = [];
  if (p.name && others.some((s) => s.name.toLowerCase() === p.name!.toLowerCase())) taken.push({ field: 'name', code: 'DUPLICATE', message: 'A subject with this name already exists.' });
  if (p.code && others.some((s) => s.code.toLowerCase() === p.code!.toLowerCase())) taken.push({ field: 'code', code: 'DUPLICATE', message: 'A subject with this code already exists.' });
  if (taken.length) throw new ApiError('conflict', 409, 'CONFLICT', 'A subject with this name or code already exists.', taken);
}

export async function addSubject(p: CreateSubjectPayload): Promise<SubjectListItem> {
  await delay();
  needLevel(p.level);
  refuseTaken(p);
  const item: SubjectListItem = { id: slug(p.name), ...p, class_count: 0, status: 'ACTIVE' };
  items.push(item);
  return item;
}

export async function patchSubject(id: string, p: SubjectPatch): Promise<void> {
  await delay();
  needAdmin();
  const shown = visible().find((s) => s.id === id);
  if (!shown) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Subject was not found.');
  needLevel(shown.level);
  if (p.level) needLevel(p.level);
  if (p.level && p.level !== shown.level && shown.class_count) throw new ApiError('conflict', 409, 'CONFLICT', 'The level cannot change while classes take this subject.');
  refuseTaken(p, id);
  Object.assign(items.find((s) => s.id === id)!, p);
  if (p.name) classSubjectLinks().filter((l) => l.subject.id === id).forEach((l) => { l.subject = { id, name: p.name! }; });
}

/** Active, and taught in the division. */
export const subjectFits = (id: string, d: Division) => items.some((s) => s.id === id && s.status === 'ACTIVE' && (s.level === 'BOTH' || s.level === d));

let seq = 0;
export async function addClassSubject(classId: string, subjectId: string): Promise<ClassSubject> {
  await delay();
  needAdmin();
  if (!allClasses.some((c) => c.id === classId && canSeeClass(c.id))) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  const subject = visible().find((s) => s.id === subjectId);
  if (!subject || subject.status !== 'ACTIVE' || (subject.level !== 'BOTH' && subject.level !== divisionOfClass(classId)))
    throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose an active subject for this class.');
  if (classSubjectLinks().some((l) => l.class_id === classId && l.subject.id === subjectId)) throw new ApiError('conflict', 409, 'CONFLICT', 'This class already takes this subject.');
  const link = { id: `${classId}:${subjectId}:n${++seq}`, class_id: classId, subject: { id: subjectId, name: subject.name }, teacher_id: null };
  classSubjectLinks().push(link);
  return toClassSubject(link);
}
