import type { Division } from '../../types';
import { DIVISIONS_OF, managedDivisions } from '../../utils/divisions';
import { ApiError } from '../apiClient';
import { signedIn } from './auth';
import { activeYear, hasSampleRecords, schoolNow } from './calendarStore';

// What the signed-in sample user may see and change, as the backend would enforce it (contract §7.5, §7.6, §8.1).
// The first sample schools share one set of records; a JHS-only or SHS-only school is that set without the other division.
// Whatever an admin adds belongs to their own school, and a new school starts with nothing.
const owners = new Map<string, string>();
export const own = (id: string) => { owners.set(id, schoolNow()); };
export const ownedHere = (id: string) => (owners.has(id) ? owners.get(id) === schoolNow() : hasSampleRecords());

/** One of a teacher's classes, with the ids of the subjects they teach there now. */
export interface Taught { class_id: string; is_class_teacher: boolean; subject_ids: string[]; }
// Filled in by teachers.ts, which holds the records. That file needs this one, so it cannot be imported here.
let taughtBy: ((teacherId: string) => Taught[]) | null = null;
export const provideTaught = (find: (teacherId: string) => Taught[]) => { taughtBy = find; };

/** The signed-in teacher and their classes, or null for anyone else. A teacher account without a teacher record has none. */
export function teacherNow(): { id: string; user_id: string; classes: Taught[] } | null {
  const me = signedIn();
  if (me?.role !== 'TEACHER') return null;
  if (!taughtBy) throw new Error('fixtures/teachers.ts must be loaded before a teacher’s records are read.');
  const inThisSchool = (t: Taught) => DIVISIONS_OF[me.school?.school_type ?? 'JHS_SHS'].includes(divisionOfClass(t.class_id));
  return { id: me.person_id ?? '', user_id: me.id, classes: me.person_id && activeYear() ? taughtBy(me.person_id).filter(inThisSchool) : [] };
}

export function scopeNow() {
  const me = signedIn();
  // No record inside a school is open to a Super Admin (contract §7.1).
  if (me?.role === 'SUPER_ADMIN') throw new ApiError('forbidden', 403, 'FORBIDDEN');
  const type = me?.school?.school_type ?? 'JHS_SHS';
  const school = DIVISIONS_OF[type];
  const teacher = teacherNow();
  if (teacher) {
    const divisions = school.filter((d) => teacher.classes.some((c) => divisionOfClass(c.class_id) === d));
    return { school, divisions, managesSchool: false, key: `teacher/${teacher.user_id}` };
  }
  const divisions = me ? managedDivisions(type, me.administrative_scope) : school;
  return { school, divisions, managesSchool: divisions.length === school.length, key: `${type}/${divisions.join('+')}` };
}

export const canSee = (d: Division) => scopeNow().divisions.includes(d);
export const inSchool = (d: Division) => scopeNow().school.includes(d);
export const divisionOfClass = (classId: string): Division => (classId.startsWith('jhs') ? 'JHS' : 'SHS');

/** An admin sees the classes of their divisions; a teacher only their own. */
export function canSeeClass(classId: string): boolean {
  const teacher = teacherNow();
  return teacher ? teacher.classes.some((c) => c.class_id === classId) : canSee(divisionOfClass(classId)) && ownedHere(classId);
}
/** May read everything about the class's students and take its register: its class teacher, or an admin. */
export function hasWholeClass(classId: string): boolean {
  const teacher = teacherNow();
  return teacher ? teacher.classes.some((c) => c.class_id === classId && c.is_class_teacher) : canSeeClass(classId);
}
/** Teaches the subject in the class now, or is an admin. */
export function hasSubject(classId: string, subjectId: string): boolean {
  const teacher = teacherNow();
  return teacher ? teacher.classes.some((c) => c.class_id === classId && c.subject_ids.includes(subjectId)) : canSeeClass(classId);
}

export const outOfScope = (message = 'Only an admin who manages both divisions can change this.') =>
  new ApiError('forbidden', 403, 'OUT_OF_SCOPE', message);
export function needWholeSchool(message?: string) { needAdmin(); if (!scopeNow().managesSchool) throw outOfScope(message); }
/** Refuses a teacher whatever is not in §7.6. */
export function needAdmin() { scopeNow(); if (teacherNow()) throw new ApiError('forbidden', 403, 'FORBIDDEN', 'Only a school admin can do this.'); }
