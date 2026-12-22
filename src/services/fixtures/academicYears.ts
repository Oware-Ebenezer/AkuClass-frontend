import type { AcademicYear } from '../../types/academicYear';
import { schoolYears } from './calendarStore';
import { canSee } from './scope';

/** GET /academic-years (contract §10.17): newest first, with the terms of the divisions the user manages. */
export async function academicYears(): Promise<AcademicYear[]> {
  await new Promise((r) => setTimeout(r, 150));
  return schoolYears().map(shown).sort((a, b) => b.start_date.localeCompare(a.start_date));
}
export const shown = (y: AcademicYear): AcademicYear => ({ ...y, terms: y.terms.filter((t) => canSee(t.division)).sort((a, b) => a.division.localeCompare(b.division) || a.sequence - b.sequence).map((t) => ({ ...t })) });
