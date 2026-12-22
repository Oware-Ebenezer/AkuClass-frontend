import type { AcademicYear, AcademicYearStatus, Term } from '../../types/academicYear';
import type { Division } from '../../types';
import { signedIn } from './auth';

// Dev-only data: the academic years of each sample school. The 2026/2027 dates are the ones the Ghana Education Service
// published: three terms for JHS, two semesters for SHS (single track). Earlier years reuse them. A new school starts empty.
const CALENDAR: [Division, string, string, number, string, number][] = [
  ['JHS', 'Term 1', '09-08', 0, '12-17', 0], ['JHS', 'Term 2', '01-05', 1, '03-25', 1], ['JHS', 'Term 3', '04-20', 1, '07-22', 1],
  ['SHS', 'Semester 1', '09-18', 0, '01-29', 1], ['SHS', 'Semester 2', '03-30', 1, '07-30', 1],
];
const CURRENT = 2026;

const sampleYears = (): AcademicYear[] => [0, 1, 2, 3, 4, 5].map((ago) => {
  const y = CURRENT - ago;
  const id = `ay-${y}-${y + 1}`;
  const seen = { JHS: 0, SHS: 0 };
  const terms = CALENDAR.map(([division, name, from, a, to, b]): Term => {
    const sequence = ++seen[division];
    const status: AcademicYearStatus = ago ? 'CLOSED' : sequence === 1 ? 'ACTIVE' : 'PLANNED';
    return { id: `${id}-${division.toLowerCase()}-${sequence}`, name, division, sequence, start_date: `${y + a}-${from}`, end_date: `${y + b}-${to}`, status };
  });
  return { id, name: `${y}/${y + 1}`, start_date: `${y}-09-01`, end_date: `${y + 1}-07-31`, status: ago ? 'CLOSED' : 'ACTIVE', terms };
});

/** The schools that share the generated records. Any other school has only what its admins add. */
const WITH_RECORDS = ['sch-1', 'sch-2', 'sch-3', 'sch-4'];
export const schoolNow = () => signedIn()?.school?.id ?? 'sch-1';
export const hasSampleRecords = () => WITH_RECORDS.includes(schoolNow());

const calendars = new Map<string, AcademicYear[]>();
export function yearsOfSchool(schoolId: string): AcademicYear[] {
  if (!calendars.has(schoolId)) calendars.set(schoolId, WITH_RECORDS.includes(schoolId) ? sampleYears() : []);
  return calendars.get(schoolId)!;
}
export const schoolYears = () => yearsOfSchool(schoolNow());
export const activeYear = () => schoolYears().find((y) => y.status === 'ACTIVE');
export const activeTerm = (d: Division) => activeYear()?.terms.find((t) => t.division === d && t.status === 'ACTIVE');
export const yearById = (id: string) => schoolYears().find((y) => y.id === id);
export const termOf = (id: string) => schoolYears().flatMap((y) => y.terms).find((t) => t.id === id);
/** The year before, whose students and teachers carry over. */
export const previousYear = (y: AcademicYear) => schoolYears().filter((x) => x.id !== y.id && x.status !== 'PLANNED' && x.start_date < y.start_date).sort((a, b) => b.start_date.localeCompare(a.start_date))[0];

const sampleTerm = (id: string) => { const m = id.match(/^ay-(\d+)-\d+-(?:jhs|shs)-(\d)$/); return m && { year: Number(m[1]), sequence: Number(m[2]) }; };
/** Terms that come with made-up results and registers. One opened here starts empty. */
export const startedInSample = (termId: string) => { const t = sampleTerm(termId); return !!t && (t.year < CURRENT || t.sequence === 1); };
export const closedInSample = (termId: string) => { const t = sampleTerm(termId); return !!t && t.year < CURRENT; };

/** What /auth/me says about the calendar (contract §6.5). */
export function contextOf(schoolId: string, divisions: Division[]) {
  const y = yearsOfSchool(schoolId).find((x) => x.status === 'ACTIVE');
  return {
    academic_year: y ? { id: y.id, name: y.name } : null,
    terms: (y?.terms ?? []).filter((t) => t.status === 'ACTIVE' && divisions.includes(t.division)).map(({ id, name, division }) => ({ id, name, division })),
  };
}
