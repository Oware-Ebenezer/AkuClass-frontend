import type { PaginatedResponse } from '../../types/api';
import type { ClassDetail, ClassListItem, ClassListParams, ClassPatch, ClassPayload, ClassRosterParams, ClassStatus } from '../../types/class';
import type { Student } from '../../types/student';
import { ApiError } from '../apiClient';
import { activeYear } from './calendarStore';
import { canSee, canSeeClass, hasWholeClass, needAdmin, outOfScope, own, ownedHere } from './scope';
import { classesFixture, closedClasses, lastYearOf, onTheRoll, studentsFixture } from './students';

export const TEACHERS = ['Mrs. Adwoa Boateng', 'Mr. Emmanuel Osei', 'Mr. Daniel Ofori', 'Mrs. Grace Appiah', 'Mr. Isaac Mensah', 'Mrs. Akosua Mensah',
  'Mr. Kofi Asare', 'Mrs. Comfort Frimpong', 'Mrs. Ama Owusu', 'Mr. Kwame Boateng', 'Mrs. Efua Darko', 'Mr. Yaw Quaye',
  'Mrs. Esi Tetteh', 'Mr. Samuel Amoah', 'Mrs. Abena Badu', 'Mr. Joseph Danso', 'Mrs. Serwaa Gyamfi', 'Mr. Nii Acheampong',
  'Mrs. Afia Addo', 'Mr. Kwesi Sarpong', 'Mrs. Maame Agyeman', 'Mr. Kwabena Antwi', 'Mrs. Nana Ofori', 'Mr. Kojo Asante'];

// Dev-only data. student_count is derived from the student fixtures so both screens agree.
// Every class, whoever is signed in: for building other sample data only.
export const allClasses: ClassListItem[] = classesFixture.map((c, i) => ({
  id: c.id, name: c.name, division: c.division, level: c.name.match(/^(JHS|SHS) \d/)![0], section: c.name.slice(5).trim(),
  student_count: 0, // counted when read
  class_teacher: { id: `t-${i + 1}`, display_name: TEACHERS[i % TEACHERS.length] },
  academic_year: '', status: 'ACTIVE', // the year is filled in when read
}));

const counted = (c: ClassListItem): ClassListItem => ({ ...c, academic_year: activeYear()?.name ?? '', student_count: studentsFixture.filter((s) => s.class_id === c.id).length });

export async function queryClasses(p: ClassListParams): Promise<PaginatedResponse<ClassListItem>> {
  await new Promise((r) => setTimeout(r, 200));
  const q = p.search?.trim().toLowerCase();
  const rows = allClasses.filter((c) => canSeeClass(c.id) &&
    (!q || [c.name, c.level, c.class_teacher?.display_name ?? ''].some((v) => v.toLowerCase().includes(q))) &&
    (!p.division || c.division === p.division) && (!p.status || c.status === p.status)).map(counted);
  return {
    success: true,
    data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

// The classes the signed-in user may filter by, or place a student in.
export const classOptions = (status?: ClassStatus) => allClasses.filter((c) => canSeeClass(c.id) && (!status || c.status === status));

const delay = () => new Promise((r) => setTimeout(r, 200));

export async function classDetail(id: string): Promise<ClassDetail> {
  await delay();
  const c = allClasses.find((x) => x.id === id);
  if (!c || !canSeeClass(id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  if (!hasWholeClass(id)) return counted(c);
  const rates = studentsFixture.filter((s) => s.class_id === id).map((s) => s.attendance_rate ?? 0);
  const rate = rates.length ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10 : 0;
  return { ...counted(c), attendance_summary: { rate } };
}

export async function queryRoster(id: string, p: ClassRosterParams): Promise<PaginatedResponse<Student>> {
  await delay();
  const cls = allClasses.find((x) => x.id === id);
  if (!cls || !canSeeClass(id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  const q = p.search?.trim().toLowerCase();
  const rows = studentsFixture
    .filter((s) => s.class_id === id && (!q || s.display_name.toLowerCase().includes(q) || s.admission_number.toLowerCase().includes(q)) && (!p.gender || s.gender === p.gender))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
  return {
    success: true,
    data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size).map((s) => ({ ...(hasWholeClass(id) ? s : onTheRoll(s)), last_year: lastYearOf(s) })),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

function refuseTakenName(name: string, id?: string) {
  if (!name) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Enter a class name.', [{ field: 'name', code: 'REQUIRED', message: 'Enter a class name.' }]);
  if (allClasses.some((c) => c.id !== id && ownedHere(c.id) && c.name.toLowerCase() === name.toLowerCase()))
    throw new ApiError('conflict', 409, 'CONFLICT', 'This class name is already in use.', [{ field: 'name', code: 'DUPLICATE', message: 'This class name is already in use.' }]);
}

let seq = 0;
export async function addClass(p: ClassPayload): Promise<ClassListItem> {
  await delay();
  needAdmin();
  const division = p.level.startsWith('JHS') ? 'JHS' as const : 'SHS' as const;
  if (!canSee(division)) throw outOfScope('You can create classes only for the division you manage.');
  refuseTakenName(p.name);
  const id = `${division.toLowerCase()}-new-${++seq}`; // the sample data reads the division from the id
  const item: ClassListItem = { id, name: p.name, division, level: p.level, section: p.section, student_count: 0, class_teacher: null, academic_year: activeYear()?.name ?? '', status: 'ACTIVE' };
  own(id);
  allClasses.push(item);
  classesFixture.push({ id, name: p.name, division });
  return item;
}

export async function patchClass(id: string, p: ClassPatch): Promise<ClassListItem> {
  await delay();
  needAdmin();
  const c = allClasses.find((x) => x.id === id);
  if (!c || !canSeeClass(id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  if (p.name !== undefined) refuseTakenName(p.name, id);
  if (p.status === 'INACTIVE' && studentsFixture.some((s) => s.class_id === id && s.status === 'ACTIVE'))
    throw new ApiError('conflict', 409, 'CONFLICT', 'This class still has active students. Move them to another class first.');
  Object.assign(c, p);
  if (c.status === 'INACTIVE') closedClasses.add(id); else closedClasses.delete(id);
  if (p.name) {
    classesFixture.find((x) => x.id === id)!.name = p.name;
    studentsFixture.filter((s) => s.class_id === id).forEach((s) => { s.class_name = p.name!; });
  }
  return counted(c);
}
