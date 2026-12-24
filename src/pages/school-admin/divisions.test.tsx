import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { audiencesFor } from '../../constants/announcement';
import { SessionContext, toSession } from '../../context/session';
import { getAcademicRecord, getStudent, getStudentSummary, listStudents } from '../../services/studentService';
import type { AdministrativeScope, CurrentUser, SchoolType } from '../../types/auth';
import StudentProfilePage from './students/StudentProfilePage';
import StudentsPage from './students/StudentsPage';

vi.mock('../../services/studentService');
vi.mock('../../services/classService', () => ({ getClassOptions: async () => [] }));

const session = (school_type: SchoolType, administrative_scope: AdministrativeScope) => toSession({
  id: 'u', display_name: 'Ama', role: 'SCHOOL_ADMIN', status: 'ACTIVE', must_change_password: false, administrative_scope,
  school: { id: 's', name: 'S', code: 'S', school_type, logo_url: null }, academic_context: null,
} satisfies CurrentUser);
const open = (type: SchoolType, scope: AdministrativeScope, page: ReactNode) => render(
  <SessionContext.Provider value={session(type, scope)}>
    <MemoryRouter initialEntries={['/s1']}><Routes><Route path="/:studentId" element={page} /></Routes></MemoryRouter>
  </SessionContext.Provider>);

const student = {
  id: 's1', admission_number: 'A1', display_name: 'Kojo Asare', email: '', photo_url: null, division: 'SHS' as const, class_id: 'c', class_name: 'SHS 1 Business',
  gender: 'MALE' as const, attendance_rate: 90, status: 'ACTIVE' as const,
};
beforeEach(() => {
  const list = { success: true as const, data: [student], pagination: { page: 1, page_size: 10, total: 1, total_pages: 1 } };
  vi.mocked(listStudents).mockClear().mockResolvedValue(list);
  vi.mocked(getStudentSummary).mockResolvedValue({ total: 1, jhs: 0, shs: 1, enrolled_this_term: 0, average_attendance: 90, attendance_change: 0 });
  vi.mocked(getAcademicRecord).mockClear().mockImplementation(async (_id, yearId) => ({
    academic_year: { id: yearId, name: yearId }, class: { id: 'c', name: 'JHS 3A', division: 'JHS' },
    terms: ['Term 1', 'Term 2'].map((name) => ({ term: { id: name, name, status: 'CLOSED' }, results: [], attendance: { sessions: 50, present: 45, absent: 5, late: 0, excused: 0, rate: name === 'Term 1' ? 70 : 90 } })),
  }));
  vi.mocked(getStudent).mockResolvedValue({
    ...student, date_of_birth: '2010-01-01', admission_date: '2023-09-08', academic_year: '2025/2026', first_name: 'Kojo', other_names: null, last_name: 'Asare', phone: null, address: null,
    guardian_name: 'G', guardian_relationship: null, guardian_phone: '+233200000000', guardian_email: null, guardian_address: null,
    enrollment_history: [
      { id: 'h1', academic_year_id: 'y26', academic_year: '2026/2027', class_name: 'SHS 1', division: 'SHS', class_teacher: null, start_date: '2026-09-01', end_date: null, is_current: true, outcome: null },
      { id: 'h2', academic_year_id: 'y25', academic_year: '2025/2026', class_name: 'JHS 3A', division: 'JHS', class_teacher: 'T', start_date: '2025-09-01', end_date: '2026-07-31', is_current: false, outcome: 'COMPLETED' },
    ],
  });
});

describe('the student list', () => {
  it('offers both divisions only to an admin of both', async () => {
    open('JHS_SHS', 'BOTH', <StudentsPage />);
    expect(await screen.findByLabelText('Division')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Moved to SHS' })).toBeNull();
  });
  it.each([['JHS', 'JHS'], ['SHS', 'SHS'], ['JHS_SHS', 'SHS']] as const)('has no JHS/SHS choice in a %s school with scope %s', async (type, scope) => {
    open(type, scope, <StudentsPage />);
    await screen.findByText('Kojo Asare');
    expect(screen.queryByLabelText('Division')).toBeNull();
    expect(screen.queryByRole('columnheader', { name: 'Division' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Moved to SHS' })).toBeNull();
  });
  it('lets a JHS head of a combined school list students who moved on', async () => {
    open('JHS_SHS', 'JHS', <StudentsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Moved to SHS' }));
    expect(listStudents).toHaveBeenLastCalledWith(expect.objectContaining({ moved_on: true, academic_year_id: undefined }));
  });
});

describe('the profile of a student now in SHS', () => {
  it('is read-only for the JHS head', async () => {
    open('JHS_SHS', 'JHS', <StudentProfilePage />);
    expect(await screen.findByText(/has moved to SHS/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Edit Student/ })).toBeNull();
    // Only the JHS year is offered and asked for.
    expect([...(await screen.findByLabelText<HTMLSelectElement>('Academic year')).options].map((o) => o.text)).toEqual(['2025/2026']);
    expect(vi.mocked(getAcademicRecord).mock.calls).toEqual([['s1', 'y25']]);
  });
  it.each(['SHS', 'BOTH'] as const)('can be edited with scope %s', async (scope) => {
    open('JHS_SHS', scope, <StudentProfilePage />);
    expect(await screen.findByRole('button', { name: /Edit Student/ })).toBeTruthy();
    expect(screen.queryByText(/has moved to/)).toBeNull();
    // The JHS years are there too; the latest term shows first, and the term choice drives the attendance card.
    await userEvent.selectOptions(screen.getByLabelText('Academic year'), '2025/2026');
    expect(getAcademicRecord).toHaveBeenLastCalledWith('s1', 'y25');
    expect(await screen.findByText('90%')).toBeTruthy();
    await userEvent.selectOptions(screen.getByLabelText('Term'), 'Term 1');
    expect(screen.getByText('70%')).toBeTruthy();
  });
});

describe('who an announcement can address (§10.10)', () => {
  it.each([
    ['JHS_SHS', 'BOTH', ['SCHOOL', 'JHS', 'SHS', 'CLASS', 'STAFF']], ['JHS_SHS', 'JHS', ['JHS', 'CLASS']],
    ['SHS', 'SHS', ['SCHOOL', 'CLASS', 'STAFF']],
  ] as const)('%s school, %s scope', (type, scope, expected) => {
    expect(audiencesFor(session(type, scope))).toEqual(expected);
  });
});
