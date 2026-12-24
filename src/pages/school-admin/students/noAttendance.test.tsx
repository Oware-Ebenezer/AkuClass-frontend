import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import type { Student } from '../../../types/student';
import { EnrollmentHistoryCard } from './profile/EnrollmentHistoryCard';
import { StudentSummaryBand } from './StudentSummaryBand';
import { StudentsTable } from './StudentsTable';

vi.mock('../../../context/session', () => ({ useSession: () => ({ divisions: ['JHS'], managesSchool: false, year: null }) }));

const student: Student = {
  id: 's1', admission_number: 'GH 001', display_name: 'Esi Boateng', email: null, photo_url: null, division: 'JHS', class_id: null, class_name: null,
  gender: 'FEMALE', attendance_rate: null, status: 'ACTIVE',
};

it('shows a dash, not a percentage, while no register was taken', () => {
  render(<MemoryRouter><StudentsTable rows={[student]} onChanged={() => {}} />
    <StudentSummaryBand summary={{ total: 1, jhs: 1, shs: 0, enrolled_this_term: 1, average_attendance: null, attendance_change: null }} /></MemoryRouter>);
  expect(screen.getAllByText('—')).toHaveLength(2);
  expect(screen.getByText('No registers yet')).toBeTruthy();
  expect(screen.queryByText(/%/)).toBeNull();
});

it('shows when a student was in each class, and the class teacher only once there is one', () => {
  const base = { academic_year_id: 'y', division: 'JHS' as const, outcome: null };
  render(<EnrollmentHistoryCard history={[
    { ...base, id: 'a', academic_year: '2026/2027', class_name: 'JHS 2A', class_teacher: null, start_date: '2026-09-08', end_date: null, is_current: true },
    { ...base, id: 'b', academic_year: '2025/2026', class_name: 'JHS 1A', class_teacher: 'Mr Owusu', start_date: '2025-09-08', end_date: '2026-07-31', is_current: false },
  ]} />);
  expect(screen.getByText(/^Since Sept? 2026$/)).toBeTruthy();
  expect(screen.getByText(/^Class Teacher: Mr Owusu • Sept? 2025 – Jul 2026$/)).toBeTruthy();
});
