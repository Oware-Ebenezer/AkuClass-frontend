import { createContext, useContext } from 'react';
import type { Division, User } from '../types';
import type { CurrentUser } from '../types/auth';
import type { MyClass } from '../types/teaching';
import { DIVISIONS_OF, managedDivisions } from '../utils/divisions';

// The signed-in user, as the screens behind sign-in use it. A Super Admin has no school, year or divisions (contract §6.5).
export interface Session {
  user: User;
  schoolName: string;
  /** The active academic year, where screens start. Null when the school has none. */
  year: { id: string; name: string } | null;
  /** The active term of each division this user manages or teaches in (contract §6.5, §9.6). */
  terms: { id: string; name: string; division: Division }[];
  /** "2026/2027 · Term 1", or "… · JHS Term 1 · SHS Semester 1" for both divisions. Empty for a Super Admin. */
  period: string;
  /** The divisions an admin manages, never empty, or a teacher teaches in. With one, screens show no JHS/SHS choices (contract §8.1). */
  divisions: Division[];
  /** The school has both JHS and SHS, whatever this user manages. */
  combinedSchool: boolean;
  /** Manages every division the school has, so may change what the whole school shares (contract §7.5). Never a teacher. */
  managesSchool: boolean;
  isTeacher: boolean;
  isSuperAdmin: boolean;
  /** A teacher's classes and their role in each (contract §7.6). Empty for an admin, who is limited by division instead. */
  myClasses: MyClass[];
}

/** May take the register and read everything about the students of a class: its class teacher, or an admin. */
export const hasWholeClass = ({ isTeacher, myClasses }: Session, classId: string | null) =>
  !isTeacher || myClasses.some((c) => c.class.id === classId && c.is_class_teacher);

/** May set and mark work and enter results: teaches the subject in the class now, or is an admin. */
export const hasSubject = ({ isTeacher, myClasses }: Session, classId: string, subjectId: string) =>
  !isTeacher || myClasses.some((c) => c.class.id === classId && c.subjects.some((s) => s.subject.id === subjectId));

export function toSession(me: CurrentUser, myClasses: MyClass[] = []): Session {
  const isTeacher = me.role === 'TEACHER';
  const isSuperAdmin = me.role === 'SUPER_ADMIN';
  const year = me.academic_context?.academic_year ?? null;
  const inSchool = me.school ? DIVISIONS_OF[me.school.school_type] : [];
  const divisions = isTeacher ? inSchool.filter((d) => myClasses.some((c) => c.class.division === d))
    : me.school ? managedDivisions(me.school.school_type, me.administrative_scope) : [];
  const terms = (me.academic_context?.terms ?? []).filter((t) => divisions.includes(t.division));
  const termNames = terms.map((t) => (divisions.length > 1 ? `${t.division} ${t.name}` : t.name));
  return {
    user: { id: me.id, displayName: me.display_name, role: me.role },
    schoolName: me.school?.name ?? '',
    year,
    terms,
    period: [year?.name, ...termNames].filter(Boolean).join(' · ') || (isSuperAdmin ? '' : 'No active term'),
    divisions,
    combinedSchool: inSchool.length > 1,
    managesSchool: !isTeacher && !isSuperAdmin && divisions.length === inSchool.length,
    isTeacher,
    isSuperAdmin,
    myClasses,
  };
}

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession is only for screens behind RequireStaff or RequireSuperAdmin.');
  return session;
}
