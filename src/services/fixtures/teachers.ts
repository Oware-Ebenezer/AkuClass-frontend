import type { PaginatedResponse } from '../../types/api';
import type { ClassSubject } from '../../types/class';
import type { Subject, Teacher, TeacherCreateResult, TeacherDetail, TeacherListParams, TeacherPayload } from '../../types/teacher';
import { ApiError } from '../apiClient';
import type { FieldError } from '../../types/api';
import type { AccountStatus, Division, SignInAccount } from '../../types';
import { giveTemporaryPassword, updateAccount } from './auth';
import { TEACHERS, allClasses } from './classes';
import type { ClassTeaching, StaffRef, TeachingPlan } from '../../types/calendar';
import { activeTerm, activeYear } from './calendarStore';
import { notifyTeacher } from './outbox';
import { canSee, canSeeClass, divisionOfClass, inSchool, needAdmin, outOfScope, own, ownedHere, provideTaught, scopeNow } from './scope';
import { studentsFixture, tempPassword } from './students';

// Dev-only data. The first 24 teachers are the class teachers from the classes fixture, so
// both screens agree; level, subjects and classes are derived from their class assignments.
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
export const JHS_SUBJECTS = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies', 'ICT', 'Basic Design & Tech (BDT)', 'Ghanaian Language (Twi)', 'French', 'Religious & Moral Education', 'Creative Arts'];
export const SHS_SUBJECTS = ['Core Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature in English', 'Business Management', 'Elective Mathematics'];
// English is taught in both divisions, so it is there twice.
export const subjectsFixture = [
  ...JHS_SUBJECTS.map((name) => ({ id: slug(name), name, level: 'JHS' as Division })),
  ...SHS_SUBJECTS.map((name) => ({ id: JHS_SUBJECTS.includes(name) ? `${slug(name)}-shs` : slug(name), name, level: 'SHS' as Division })),
];
const named = ({ id, name }: Subject): Subject => ({ id, name });

const allowed = (subject: string, division: Division) => listOf(division).includes(subject);
const EXTRA = ['Mr. Kwabena Nkrumah', 'Mrs. Rita Opoku', 'Mr. Eric Yeboah', 'Mrs. Gifty Ansah', 'Mr. Michael Adjei', 'Mrs. Patience Larbi',
  'Mr. Francis Bonsu', 'Mrs. Mercy Konadu', 'Mr. Richard Amponsah', 'Mrs. Josephine Dadzie', 'Mr. Stephen Kyei', 'Mrs. Beatrice Ampofo',
  'Mr. Prince Ntim', 'Mrs. Felicia Adu', 'Mr. Collins Mensa', 'Mrs. Hannah Owusu', 'Mr. Albert Tawiah', 'Mrs. Victoria Sackey',
  'Mr. Bernard Okyere', 'Mrs. Dorcas Asamoah', 'Mr. Vincent Kuffour', 'Mrs. Christiana Ayew', 'Mr. Patrick Wiredu', 'Mrs. Lydia Baffoe'];

type Person = Omit<Teacher, 'display_name' | 'level' | 'subjects' | 'classes'> & { title: string };
const nameOf = (t: Person) => [t.title, t.first_name, t.other_names, t.last_name].filter(Boolean).join(' ');

/** A subject taught in a class, and who teaches it now. Teachers' levels, subjects and classes all follow from these. */
interface Link { id: string; class_id: string; subject: Subject; teacher_id: string | null; }
let store: { people: Person[]; links: Link[] } | null = null;

function data() {
  if (store) return store;
  const people: Person[] = [];
  const links: Link[] = [];
  const classes = allClasses.slice(0, 24);
  for (let k = 0; k < 48; k++) {
    const own = k < 24 ? classes[k] : undefined;
    const picks = own ? [own, classes[(k * 5 + 3) % 24]] : [classes[(k * 7) % 24], classes[(k * 11 + 5) % 24]];
    const [title, first, last] = (own ? TEACHERS[k] : EXTRA[k - 24]).split(' ');
    const id = `t-${k + 1}`;
    people.push({
      id, staff_number: `AKC-T-${String(101 + k).padStart(4, '0')}`, title, first_name: first, other_names: null, last_name: last,
      email: `${first[0]}.${last}@akuclass.edu.gh`.toLowerCase(),
      phone: `0${[24, 20, 27, 50][k % 4]} ${100 + ((k * 37) % 900)} ${1000 + ((k * 911) % 9000)}`, photo_url: null,
      status: k === 30 || k === 41 ? 'INACTIVE' : k === 44 ? 'SUSPENDED' : 'ACTIVE',
    });
    // One subject in each division they teach in, which may also be on the other division's list.
    const uniq = [...new Map(picks.map((c) => [c.id, c])).values()];
    const names = [...new Set(uniq.map((c) => c.division))].map((d) => listOf(d)[(k * 3 + (d === 'SHS' ? 1 : 0)) % 10]);
    for (const c of uniq) for (const name of new Set(names)) {
      if (allowed(name, c.division)) links.push({ id: `${c.id}:${slug(name)}:${id}`, class_id: c.id, subject: named(subjectsFixture.find((x) => x.name === name && x.level === c.division)!), teacher_id: id });
    }
  }
  store = { people, links };
  return store;
}
const listOf = (d: Division) => (d === 'JHS' ? JHS_SUBJECTS : SHS_SUBJECTS);
export const classSubjectLinks = () => data().links;

provideTaught((teacherId) => {
  const links = data().links.filter((l) => l.teacher_id === teacherId);
  return allClasses.filter((c) => c.class_teacher?.id === teacherId || links.some((l) => l.class_id === c.id))
    .map((c) => ({ class_id: c.id, is_class_teacher: c.class_teacher?.id === teacherId, subject_ids: links.filter((l) => l.class_id === c.id).map((l) => l.subject.id) }));
});

// A teacher is listed for the divisions they teach in, or everywhere while they have no classes. Classes and subjects
// outside the admin's scope are left out, but the level still says the teacher works in both divisions (contract §7.5).
function visible(): Teacher[] {
  const { people, links } = data();
  return people.flatMap((person) => {
    if (!ownedHere(person.id)) return [];
    const taught = links.filter((l) => l.teacher_id === person.id);
    const ids = [...new Set([...allClasses.filter((c) => c.class_teacher?.id === person.id).map((c) => c.id), ...taught.map((l) => l.class_id)])];
    const seen = ids.filter((c) => canSee(divisionOfClass(c)));
    if (ids.length && !seen.length) return [];
    const divisions = [...new Set(ids.map(divisionOfClass).filter(inSchool))];
    const { id, staff_number, first_name, other_names, last_name, email, phone, photo_url, status } = person;
    return [{
      id, staff_number, first_name, other_names, last_name, email, phone, photo_url, status, display_name: nameOf(person), level: divisions.length > 1 ? 'BOTH' as const : divisions[0] ?? null,
      subjects: [...new Set(taught.filter((l) => seen.includes(l.class_id)).map((l) => l.subject.name))],
      classes: seen.map((cid) => { const c = allClasses.find((x) => x.id === cid)!; return { id: cid, name: c.name, is_class_teacher: c.class_teacher?.id === id }; }),
    }];
  });
}

export async function queryTeachers(p: TeacherListParams): Promise<PaginatedResponse<Teacher>> {
  await new Promise((r) => setTimeout(r, 200));
  needAdmin();
  const q = p.search?.trim().toLowerCase();
  const rows = visible().filter((t) =>
    (!q || [t.display_name, t.staff_number, ...t.subjects].some((v) => v.toLowerCase().includes(q))) &&
    (!p.level || t.level === p.level) && (!p.status || t.status === p.status) && (!p.subject_id || data().links.some((l) => l.teacher_id === t.id && l.subject.id === p.subject_id && canSee(divisionOfClass(l.class_id)))));
  return {
    success: true,
    data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

const delay = () => new Promise((r) => setTimeout(r, 200));

export async function teacherDetail(id: string): Promise<TeacherDetail> {
  await delay();
  needAdmin();
  const t = visible().find((x) => x.id === id);
  if (!t) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Teacher was not found.');
  const detailed = t.classes.map((r) => {
    const division = divisionOfClass(r.id);
    return { ...r, division, student_count: studentsFixture.filter((x) => x.class_id === r.id).length };
  });
  const assignments = detailed.flatMap((c) => data().links.filter((l) => l.teacher_id === t.id && l.class_id === c.id).map((l) => ({
    id: `${t.id}:${c.id}:${l.subject.id}`, subject: l.subject, class: { id: c.id, name: c.name },
    is_class_teacher: c.is_class_teacher, academic_year: activeYear()?.name ?? '',
  })));
  return { ...t, classes: detailed, assignments, academic_year: activeYear()?.name ?? '' };
}

export async function classSubjects(classId: string, yearId?: string): Promise<ClassSubject[]> {
  await delay();
  if (!canSeeClass(classId)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  return subjectsOfClass(classId, yearId);
}

// The same, whoever is signed in: for building other sample data only.
export const subjectsOfClass = (classId: string, yearId?: string): ClassSubject[] => (past.get(`${yearId}|${classId}`)?.links ?? data().links.filter((l) => l.class_id === classId)).map(toClassSubject);

// Who taught what in the years closed here. The made-up earlier years show the teachers of now.
const past = new Map<string, { class_teacher_id: string | null; links: Link[] }>();
export const isActiveTeacher = (id: string) => visible().some((t) => t.id === id && t.status === 'ACTIVE');
function staffRef(id: string | null | undefined): StaffRef | null {
  const t = data().people.find((x) => x.id === id);
  return t ? { id: t.id, display_name: nameOf(t), active: t.status === 'ACTIVE' } : null;
}
export function teachingOf(classId: string, yearId?: string): ClassTeaching {
  const was = past.get(`${yearId}|${classId}`);
  // A subject taught by two teachers in the sample data appears once.
  const subjects = new Map(subjectsOfClass(classId, yearId).map((s) => [s.subject.id, { subject: s.subject, teacher: staffRef(s.teacher?.id) }]));
  return { class_teacher: staffRef(was ? was.class_teacher_id : allClasses.find((c) => c.id === classId)?.class_teacher?.id), subjects: [...subjects.values()] };
}
/** Keeps last year's teachers for reference, and starts the new year without any. */
export function startYear(lastYearId: string, classIds: string[]) {
  for (const id of classIds) {
    const c = allClasses.find((x) => x.id === id)!;
    past.set(`${lastYearId}|${id}`, { class_teacher_id: c.class_teacher?.id ?? null, links: data().links.filter((l) => l.class_id === id) });
    c.class_teacher = null;
  }
  data().links = data().links.filter((l) => !classIds.includes(l.class_id));
}
let linkSeq = 0;
export function setTeaching(classId: string, p: TeachingPlan) {
  const teacher = data().people.find((t) => t.id === p.class_teacher_id);
  allClasses.find((c) => c.id === classId)!.class_teacher = teacher ? { id: teacher.id, display_name: nameOf(teacher) } : null;
  data().links = [...data().links.filter((l) => l.class_id !== classId), ...p.subjects.map((s) => ({ id: `${classId}:${s.subject_id}:y${++linkSeq}`, class_id: classId, subject: named(subjectsFixture.find((x) => x.id === s.subject_id)!), teacher_id: s.teacher_id }))];
}
/** Tells both teachers when one replaces the other during a term (contract §9.22). */
function tellChange(classId: string, what: string, from: string | null | undefined, to: string | null) {
  const term = activeTerm(divisionOfClass(classId));
  if (!term || from === to) return;
  const send = (id: string, title: string, message: string) => notifyTeacher(id, { type: 'TEACHING_ASSIGNED', title, message, reference_type: 'TEACHING', reference_id: term.id });
  if (to) send(to, `New for you: ${what}`, `You are now responsible for ${what}.`);
  if (from) send(from, `No longer yours: ${what}`, `${to ? 'Another teacher is' : 'You are no longer'} responsible for ${what}${to ? ' now' : ''}.`);
}

/** A teacher as other records show them, even when they no longer teach there. */
export function staffCard(id: string | undefined) {
  const t = data().people.find((x) => x.id === id);
  return t ? { id: t.id, display_name: nameOf(t), staff_number: t.staff_number } : null;
}

export function toClassSubject(l: Link): ClassSubject {
  const t = data().people.find((x) => x.id === l.teacher_id);
  return {
    id: l.id, subject: l.subject, teacher_assignment_id: t ? `${t.id}:${l.class_id}:${l.subject.id}` : null,
    teacher: staffCard(t?.id),
  };
}

const notFound = (what: string) => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', `${what} was not found.`);
/** A teacher this admin may change. One who also teaches in the other division needs an admin of both (contract §7.5). */
function changeable(id: string): Person {
  needAdmin();
  const t = visible().find((x) => x.id === id);
  if (!t) throw notFound('Teacher');
  if (t.level === 'BOTH' && !scopeNow().managesSchool) throw outOfScope('This teacher also teaches in the other division, so only an admin who manages both can change them.');
  return data().people.find((x) => x.id === id)!;
}
function activeTeacher(id: string): Person {
  const t = visible().some((x) => x.id === id) && data().people.find((x) => x.id === id);
  if (!t || t.status !== 'ACTIVE') throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Choose an active teacher.', [{ field: 'teacher_id', code: 'INVALID', message: 'Choose an active teacher.' }]);
  return t;
}
function refuseTaken(p: Partial<TeacherPayload>, id?: string) {
  const others = data().people.filter((t) => t.id !== id);
  const taken: FieldError[] = [];
  if (p.staff_number && others.some((t) => t.staff_number.toLowerCase() === p.staff_number!.toLowerCase()))
    taken.push({ field: 'staff_number', code: 'DUPLICATE', message: 'This staff number is already used in your school.' });
  if (p.email && (others.some((t) => t.email === p.email) || studentsFixture.some((s) => s.email === p.email)))
    taken.push({ field: 'email', code: 'DUPLICATE', message: 'This email address is already in use.' });
  if (taken.length) throw new ApiError('conflict', 409, 'CONFLICT', 'Some details are already in use.', taken);
}

export async function addTeacher(p: TeacherPayload): Promise<TeacherCreateResult> {
  await delay();
  needAdmin();
  refuseTaken(p);
  const person: Person = { ...p, id: `t-${data().people.length + 1}`, title: '', photo_url: null, status: 'ACTIVE' };
  data().people.push(person);
  own(person.id);
  return { teacher: { id: person.id, display_name: nameOf(person), staff_number: p.staff_number }, account: newAccount(person) };
}

function newAccount(t: Person): SignInAccount {
  const temporary_password = tempPassword();
  giveTemporaryPassword({ id: t.id, role: 'TEACHER', display_name: nameOf(t), login: t.email, email: t.email }, temporary_password);
  return { username: t.email, temporary_password };
}

export async function resetPassword(id: string): Promise<SignInAccount> {
  await delay();
  const t = changeable(id);
  if (t.status !== 'ACTIVE') throw new ApiError('conflict', 409, 'CONFLICT', 'Activate this teacher before resetting their password.');
  return newAccount(t);
}

export async function patchTeacher(id: string, p: Partial<TeacherPayload>): Promise<void> {
  await delay();
  const t = changeable(id);
  refuseTaken(p, id);
  Object.assign(t, p);
  updateAccount(id, { display_name: nameOf(t), login: t.email.toLowerCase(), email: t.email.toLowerCase() });
  allClasses.filter((c) => c.class_teacher?.id === id).forEach((c) => { c.class_teacher = { id, display_name: nameOf(t) }; });
}

export async function setTeacherStatus(id: string, status: AccountStatus): Promise<void> {
  await delay();
  changeable(id).status = status;
  updateAccount(id, { status });
}

export async function setClassTeacher(classId: string, teacherId: string): Promise<void> {
  await delay();
  needAdmin();
  const c = allClasses.find((x) => x.id === classId && canSeeClass(x.id));
  if (!c) throw notFound('Class');
  if (!activeYear()) throw new ApiError('conflict', 409, 'CONFLICT', 'Open an academic year first.');
  const was = c.class_teacher?.id;
  activeTeacher(teacherId);
  tellChange(classId, `class teacher of ${c.name}`, was, teacherId);
  c.class_teacher = { id: teacherId, display_name: nameOf(activeTeacher(teacherId)) };
}

export async function setSubjectTeacher(classSubjectId: string, teacherId: string | null): Promise<ClassSubject> {
  await delay();
  needAdmin();
  const l = data().links.find((x) => x.id === classSubjectId && canSeeClass(x.class_id));
  if (!l) throw notFound('Subject');
  const was = l.teacher_id;
  l.teacher_id = teacherId && activeTeacher(teacherId).id;
  tellChange(l.class_id, `${l.subject.name} in ${allClasses.find((c) => c.id === l.class_id)!.name}`, was, l.teacher_id);
  return toClassSubject(l);
}

export { visible as visibleTeachers };
