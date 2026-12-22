import type { Division } from './index';

// docs/api-contract.md §9.5, §9.6, §10.17 (v1.5).
export type AcademicYearStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED';

export interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
  terms: Term[];
}

/** JHS and SHS follow different calendars, so a term belongs to one division. A semester is a term too. */
export interface Term {
  id: string;
  name: string; // "Term 1" or "Semester 1", as the school calls it
  division: Division;
  sequence: number;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
}
