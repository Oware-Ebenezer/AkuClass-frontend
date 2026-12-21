// docs/api-contract.md §9.5, §10.17 (v1.2).
export type AcademicYearStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED';

export interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: AcademicYearStatus;
}
