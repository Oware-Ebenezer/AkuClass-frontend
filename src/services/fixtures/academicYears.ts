import type { AcademicYear } from '../../types/academicYear';

// Dev-only data. Ids match constants/academicYears so the other screens' filters line up.
const years: AcademicYear[] = [
  { id: 'ay-2026-2027', name: '2026/2027', start_date: '2026-09-01', end_date: '2027-07-31', status: 'ACTIVE' },
  { id: 'ay-2025-2026', name: '2025/2026', start_date: '2025-09-01', end_date: '2026-07-31', status: 'CLOSED' },
  { id: 'ay-2024-2025', name: '2024/2025', start_date: '2024-09-01', end_date: '2025-07-31', status: 'CLOSED' },
];

export async function academicYears(): Promise<AcademicYear[]> {
  await new Promise((r) => setTimeout(r, 150));
  return years;
}
export { years as academicYearsFixture };
