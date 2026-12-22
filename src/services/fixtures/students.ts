import type { PaginatedResponse } from '../../types/api';
import type { FieldError } from '../../types/api';
import type { AccountStatus, Division, SignInAccount } from '../../types';
import type { Gender, SchoolClass, Student, StudentCreatePayload, StudentCreateResult, StudentDetail, StudentListParams, StudentPatch, StudentSummary } from '../../types/student';
import { ApiError } from '../apiClient';
import { activeYear, yearById } from './calendarStore';
import { giveTemporaryPassword, signedIn, updateAccount } from './auth';
import type { AcademicYear } from '../../types/academicYear';
import type { Outcome } from '../../types/calendar';
import { canSee, canSeeClass, hasWholeClass, inSchool, needAdmin, outOfScope, own, ownedHere, teacherNow } from './scope';

// Dev-only data. It stands in for the backend, including filtering and pagination.
const mk = (name: string, division: Division): SchoolClass => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name, division });
export const classesFixture: SchoolClass[] = [
  ...[1, 2, 3].flatMap((y) => ['A', 'B', 'C', 'D'].map((l) => mk(`JHS ${y}${l}`, 'JHS'))),
  ...[1, 2, 3].flatMap((y) => ['General Science', 'Business', 'General Arts', 'Home Economics'].map((p) => mk(`SHS ${y} ${p}`, 'SHS'))),
];

const FIRST_F = ['Ama', 'Akosua', 'Abena', 'Adwoa', 'Efua', 'Esi', 'Yaa', 'Afia', 'Akua', 'Maame', 'Serwaa', 'Nana'];
const FIRST_M = ['Kojo', 'Yaw', 'Kwame', 'Kofi', 'Kwabena', 'Daniel', 'Emmanuel', 'Kwesi', 'Nii', 'Samuel', 'Isaac', 'Joseph'];
const LAST = ['Mensah', 'Asare', 'Owusu', 'Boateng', 'Antwi', 'Ofori', 'Asante', 'Appiah', 'Darko', 'Agyeman', 'Quaye', 'Tetteh', 'Amoah', 'Badu', 'Danso', 'Frimpong', 'Gyamfi', 'Acheampong', 'Addo', 'Sarpong'];
const TOTAL = 842;
const SESSIONS = 102;
const AMA = 421;

const presentFor = (n: number) => (n === AMA ? 96 : 83 + ((n * 13) % 20));
const pct = (present: number) => Math.round((present / SESSIONS) * 1000) / 10;

const make = (n: number): Student => {
  const female = n === AMA || n % 2 === 0;
  const gender: Gender = female ? 'FEMALE' : 'MALE';
  const first = n === AMA ? 'Ama' : (female ? FIRST_F : FIRST_M)[(n * 5) % 12];
  const last = n === AMA ? 'Mensah' : LAST[(n * 7) % LAST.length];
  const division: Division = n <= 426 ? 'JHS' : 'SHS';
  const pool = classesFixture.filter((c) => c.division === division);
  const cls = n === AMA ? classesFixture.find((c) => c.name === 'JHS 2A')! : pool[(n * 3) % pool.length];
  return {
    id: `stu-${String(n).padStart(5, '0')}`, admission_number: `AKC-2026-${String(n).padStart(5, '0')}`,
    display_name: `${first} ${last}`, email: `${first}.${last}@akuclass.edu.gh`.toLowerCase(), photo_url: null,
    division, class_id: cls.id, class_name: cls.name, gender,
    attendance_rate: pct(presentFor(n)), status: n % 25 === 0 ? 'INACTIVE' : 'ACTIVE',
  };
};

const all: Student[] = Array.from({ length: TOTAL }, (_, i) => make(i + 1))
  .sort((a, b) => a.display_name.split(' ').at(-1)!.localeCompare(b.display_name.split(' ').at(-1)!) || a.display_name.localeCompare(b.display_name));

const delay = () => new Promise((r) => setTimeout(r, 200));
const numberOf = (s: Student) => Number(s.id.replace('stu-', ''));
const movedFromJhs = (s: Student) => s.division === 'SHS' && inSchool('JHS') && inSchool('SHS') && numberOf(s) <= TOTAL && numberOf(s) % 5 === 0;
/** Left the admin's division for the other one: still readable, no longer editable (contract §7.5). */
const movedOn = (s: Student) => !teacherNow() && !canSee(s.division) && canSee('JHS') && movedFromJhs(s);
/** The students an admin manages, or those in a teacher's classes. */
export const visibleStudents = () => all.filter(canSeeStudent);
/** One without a class yet is shown to the admins of their last division. */
const canSeeStudent = (s: Student) => (s.class_id ? canSeeClass(s.class_id) : !teacherNow() && canSee(s.division) && ownedHere(s.id));
/** What a subject teacher sees of a student (contract §7.6). The rest is left out, as the backend would. */
export const onTheRoll = ({ id, admission_number, display_name, photo_url, division, class_id, class_name, gender }: Student) =>
  ({ id, admission_number, display_name, photo_url, division, class_id, class_name, gender }) as Student;

export async function queryStudents(p: StudentListParams): Promise<PaginatedResponse<Student>> {
  await delay();
  needAdmin();
  const q = p.search?.trim().toLowerCase();
  const rows = (p.moved_on ? all.filter(movedOn) : visibleStudents()).filter((s) =>
    (!q || s.display_name.toLowerCase().includes(q) || s.admission_number.toLowerCase().includes(q)) &&
    (!p.division || s.division === p.division) &&
    (!p.class_id || s.class_id === p.class_id) &&
    (!p.status || s.status === p.status));
  return {
    success: true,
    data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

export async function studentSummary(): Promise<StudentSummary> {
  await delay();
  needAdmin();
  const mine = visibleStudents();
  const avg = mine.length ? mine.reduce((sum, s) => sum + s.attendance_rate, 0) / mine.length : 0;
  return {
    total: mine.length, jhs: mine.filter((s) => s.division === 'JHS').length, shs: mine.filter((s) => s.division === 'SHS').length,
    enrolled_this_term: 18, average_attendance: Math.round(avg * 10) / 10, attendance_change: 1.2,
  };
}

// Years at the school, newest first. Some SHS students moved up from this school's own JHS.
export interface Year { academic_year_id: string; academic_year: string; class_id: string; class_name: string; division: Division; outcome: Outcome | null; }
// Set once a student is registered here or moves into another year. Until then the years are made up below.
const enrolled = new Map<string, Year[]>();
export const yearsOf = (s: Student): Year[] => enrolled.get(s.id) ?? madeUpYears(s);
function madeUpYears(s: Student): Year[] {
  const n = numberOf(s);
  const now = s.class_name ?? '';
  const at = Number(now.match(/\d/)?.[0] ?? 1);
  const names = Array.from({ length: at }, (_, i) => ({ class_name: now.replace(/\d/, String(at - i)), division: s.division }));
  if (s.division === 'JHS' && n % 29 === 7) names.splice(1, 0, names[0]); // repeats this year
  if (movedFromJhs(s)) names.push(...[3, 2, 1].map((y) => ({ class_name: `JHS ${y}${'ABCD'[n % 4]}`, division: 'JHS' as const })));
  return names.map((c, i) => ({
    ...c, class_id: i === 0 ? s.class_id ?? '' : classesFixture.find((x) => x.name === c.class_name)?.id ?? '', academic_year_id: `ay-${2026 - i}-${2027 - i}`, academic_year: `${2026 - i}/${2027 - i}`,
    outcome: i === 0 ? null : names[i - 1].division !== c.division ? 'COMPLETED' : names[i - 1].class_name === c.class_name ? 'REPEATED' : 'PROMOTED',
  }));
}
/** Everyone who was in a class in a year, whatever became of them. */
export const rollIn = (classId: string, yearId: string) => all.filter((s) => yearsOf(s).some((y) => y.academic_year_id === yearId && y.class_id === classId));

/** Gives a student a class in a year, on top of what they had. */
export function enroll(s: Student, c: SchoolClass, year: AcademicYear) {
  enrolled.set(s.id, [{ academic_year_id: year.id, academic_year: year.name, class_id: c.id, class_name: c.name, division: c.division, outcome: null }, ...yearsOf(s).filter((y) => y.academic_year_id !== year.id)]);
  Object.assign(s, { class_id: c.id, class_name: c.name, division: c.division });
}
/** Takes a student out of the new year and notes how the last one ended. */
export function unenroll(s: Student, newYearId: string, lastYearId: string, outcome: Outcome | null) {
  enrolled.set(s.id, yearsOf(s).filter((y) => y.academic_year_id !== newYearId).map((y) => (y.academic_year_id === lastYearId ? { ...y, outcome } : y)));
  Object.assign(s, { class_id: null, class_name: null });
}
/** Where a student was the year before, for their teachers (contract §7.6). */
export function lastYearOf(s: Student) {
  const y = yearsOf(s).filter((x) => x.academic_year_id !== activeYear()?.id)[0];
  return y ? { class_name: y.class_name, outcome: y.outcome } : null;
}
const CLASS_TEACHERS = ['Mr. Emmanuel Osei', 'Mrs. Grace Appiah', 'Mr. Isaac Mensah', 'Mrs. Akosua Mensah', 'Mr. Kofi Asare', 'Mrs. Ama Owusu'];

/** The student and the years this user may read: all of them, or after a move only the JHS ones (contract §7.5). A teacher reads every year; academicRecord.ts limits the subjects (§7.6). */
export function readableStudent(id: string) {
  const s = all.find((x) => x.id === id);
  if (!s || !(canSeeStudent(s) || movedOn(s))) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Student was not found.');
  const years = yearsOf(s);
  return { s, years, readable: teacherNow() || canSee(s.division) ? years : years.filter((y) => canSee(y.division)) };
}
/** Cumulative attendance this year. A student registered just now has no register yet. */
export const attendanceNow = (s: Student) => (numberOf(s) > TOTAL ? null : { sessions: SESSIONS, present: presentFor(numberOf(s)) });

// What was typed in the forms, over the generated details.
type Details = Partial<Pick<StudentDetail, 'first_name' | 'other_names' | 'last_name' | 'date_of_birth' | 'admission_date' | 'phone' | 'address' | 'guardian_name'
  | 'guardian_relationship' | 'guardian_phone' | 'guardian_email' | 'guardian_address'>>;
const details = new Map<string, Details>();
const namesOf = (s: Student) => { const parts = s.display_name.split(' '); return { first_name: parts[0], other_names: parts.slice(1, -1).join(' ') || null, last_name: parts.at(-1)! }; };
const DETAIL_KEYS = ['first_name', 'other_names', 'last_name', 'date_of_birth', 'admission_date', 'phone', 'address', 'guardian_name', 'guardian_relationship', 'guardian_phone', 'guardian_email', 'guardian_address'] as const;
const detailsIn = (p: StudentPatch): Details => Object.fromEntries(DETAIL_KEYS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));

export async function studentDetail(id: string): Promise<StudentDetail> {
  await delay();
  const { s, years, readable } = readableStudent(id);
  const n = numberOf(s);
  const label = (y: Year) => { const level = y.class_name.match(/\d/)?.[0]; return level ? `${y.division === 'JHS' ? 'Junior High School' : 'Senior High School'} ${level} (${y.class_name})` : y.class_name; };
  const month = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const enrollment_history = years.map((y, i) => {
    const year = yearById(y.academic_year_id);
    const is_current = y.academic_year_id === activeYear()?.id;
    return {
      id: `h${i + 1}`, academic_year_id: y.academic_year_id, academic_year: y.academic_year, class_name: label(y), division: y.division, class_teacher: CLASS_TEACHERS[i % CLASS_TEACHERS.length],
      period: !year ? '' : is_current ? `Started ${month(year.start_date)}` : `${month(year.start_date)} – ${month(year.end_date)}`, is_current, outcome: y.outcome,
    };
  });
  if (teacherNow() && !hasWholeClass(s.class_id!)) return { ...onTheRoll(s), academic_year: years[0].academic_year, enrollment_history } as StudentDetail;
  const joined = Number(years.at(-1)!.academic_year.slice(0, 4)) || 2026;
  return {
    ...s,
    date_of_birth: n === AMA ? '2012-03-14' : `${(s.division === 'JHS' ? 2011 : 2008) + (n % 3)}-0${1 + (n % 9)}-1${n % 9}`,
    admission_date: `${joined}-09-08`, academic_year: readable[0].academic_year,
    ...namesOf(s), phone: '+233240000000', address: 'House No. B14, Residential Area, Accra',
    guardian_name: `Kofi ${s.display_name.split(' ').at(-1)!}`, guardian_relationship: 'Parent / Guardian', guardian_phone: '+233200000000',
    guardian_email: `kofi.${s.display_name.split(' ').at(-1)!.toLowerCase()}@example.com`, guardian_address: 'House No. B14, Residential Area, Accra',
    enrollment_history,
    ...details.get(s.id),
  };
}

// Stand-in for POST /students (§10.2.1, §6.9): checks what the backend checks, then adds the student to the list.
const SAFE = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const tempPassword = () => Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => SAFE[n % SAFE.length]).join('');

const usernameOf = (number: string) => `${signedIn()?.school?.code ?? 'AKC0482'}.${number}`.toLowerCase().replace(/\s+/g, '');
const usernames = new Map<string, string>(); // kept when the admission number is corrected (§6.9)
const sortByName = () => all.sort((a, b) => a.display_name.split(' ').at(-1)!.localeCompare(b.display_name.split(' ').at(-1)!) || a.display_name.localeCompare(b.display_name));
/** Inactive classes, kept here because the class list is built from this file. */
export const closedClasses = new Set<string>();

function refuseTaken(id: string | null, number?: string, email?: string | null) {
  const others = all.filter((s) => s.id !== id);
  const taken: FieldError[] = [];
  if (number && others.some((s) => s.admission_number.toLowerCase() === number.toLowerCase()))
    taken.push({ field: 'admission_number', code: 'DUPLICATE', message: 'This admission number is already used in your school.' });
  if (email && others.some((s) => s.email === email.toLowerCase()))
    taken.push({ field: 'email', code: 'DUPLICATE', message: 'This email address is already in use.' });
  if (taken.length) throw new ApiError('conflict', 409, 'CONFLICT', 'Some details are already in use.', taken);
}

/** A student this admin may change: 404 when hidden, 403 when they have moved on (contract §7.5). */
function changeable(id: string): Student {
  const { s } = readableStudent(id);
  if (teacherNow()) throw outOfScope('Only a school admin can change a student’s record.');
  if (!canSee(s.division)) throw outOfScope('This student has moved to the other division, so you cannot change their record.');
  return s;
}

export async function patchStudent(id: string, p: StudentPatch): Promise<void> {
  await delay();
  const s = changeable(id);
  refuseTaken(id, p.admission_number, p.email);
  if (!usernames.has(id)) usernames.set(id, usernameOf(s.admission_number));
  const names = { ...namesOf(s), ...details.get(id), ...p };
  details.set(id, { ...details.get(id), ...detailsIn(p) });
  Object.assign(s, {
    display_name: [names.first_name, names.other_names, names.last_name].filter(Boolean).join(' '),
    admission_number: p.admission_number ?? s.admission_number, gender: p.gender ?? s.gender, email: p.email === undefined ? s.email : p.email ?? '',
  });
  updateAccount(id, { display_name: s.display_name, email: s.email.toLowerCase() || null });
  sortByName();
}

export async function setStudentStatus(id: string, status: AccountStatus): Promise<void> {
  await delay();
  changeable(id).status = status;
  updateAccount(id, { status });
}

function newAccount(s: Pick<Student, 'id' | 'display_name' | 'email'>, username: string): SignInAccount {
  const temporary_password = tempPassword();
  giveTemporaryPassword({ id: s.id, role: 'STUDENT', display_name: s.display_name, login: username, email: s.email || null }, temporary_password);
  return { username, temporary_password };
}

export async function resetPassword(id: string): Promise<SignInAccount> {
  await delay();
  const s = changeable(id);
  return newAccount(s, usernames.get(id) ?? usernameOf(s.admission_number));
}

export async function registerStudent(p: StudentCreatePayload): Promise<StudentCreateResult> {
  await new Promise((r) => setTimeout(r, 700));
  needAdmin();
  const cls = classesFixture.find((c) => c.id === p.enrollment.class_id);
  const year = yearById(p.enrollment.academic_year_id);
  const invalid: FieldError[] = [];
  if (!cls || !canSeeClass(cls.id) || closedClasses.has(cls.id)) invalid.push({ field: 'enrollment.class_id', code: 'NOT_FOUND', message: 'Choose a class.' });
  if (!year) invalid.push({ field: 'enrollment.academic_year_id', code: 'NOT_FOUND', message: 'Choose an academic year.' });
  else if (p.admission_date < year.start_date || p.admission_date > year.end_date)
    invalid.push({ field: 'admission_date', code: 'OUT_OF_RANGE', message: `The admission date must fall within ${year.name}.` });
  if (invalid.length) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Some of the information provided is not valid.', invalid);

  const number = p.admission_number.trim();
  refuseTaken(null, number, p.email);

  const id = `stu-${String(all.length + 1).padStart(5, '0')}`;
  const display_name = [p.first_name, p.other_names, p.last_name].filter(Boolean).join(' ');
  all.push({
    id, admission_number: number, display_name, email: p.email ?? '', photo_url: null,
    division: cls!.division, class_id: cls!.id, class_name: cls!.name, gender: p.gender, attendance_rate: 0, status: 'ACTIVE',
  });
  details.set(id, detailsIn(p));
  own(id);
  enrolled.set(id, [{ academic_year_id: year!.id, academic_year: year!.name, class_id: cls!.id, class_name: cls!.name, division: cls!.division, outcome: null }]);
  sortByName();
  return {
    student: { id, admission_number: number, display_name, class: { id: cls!.id, name: cls!.name } },
    account: newAccount({ id, display_name, email: p.email ?? '' }, usernameOf(number)),
  };
}

export { all as studentsFixture };
