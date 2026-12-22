import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Header } from '../../components/layout/Header';
import { SessionContext, toSession } from '../../context/session';
import { publishAnnouncement, saveAnnouncement } from '../../services/announcementService';
import { ApiError } from '../../services/apiClient';
import { takeRollCall } from '../../services/attendanceService';
import { getResultsSummary, releaseResults } from '../../services/resultService';
import { listClassStudents } from '../../services/classService';
import type { AnnouncementListItem } from '../../types/announcement';
import { AnnouncementFormModal } from './announcements/AnnouncementFormModal';
import { RollCallDrawer } from './attendance/RollCallDrawer';
import { ReleaseResultsModal } from './results/ReleaseResultsModal';

vi.mock('../../services/announcementService');
vi.mock('../../services/attendanceService');
vi.mock('../../services/resultService');
vi.mock('../../services/classService');
vi.mock('../../hooks/useUnreadCount', () => ({ useUnreadCount: () => 0 }));
beforeEach(() => { vi.clearAllMocks(); });

describe('roll call', () => {
  const student = (n: number, display_name: string) => ({
    id: `s${n}`, admission_number: `A${n}`, display_name, email: '', photo_url: null, division: 'JHS' as const, class_id: 'c', class_name: 'JHS 1A', gender: 'MALE' as const, attendance_rate: 0, status: 'ACTIVE' as const,
  });
  const open = () => {
    vi.mocked(listClassStudents).mockResolvedValue({ success: true, data: [student(1, 'Ama Asare'), student(2, 'Kofi Badu'), student(3, 'Yaw Danso'), { ...student(4, 'Left School'), status: 'INACTIVE' }], pagination: { page: 1, page_size: 100, total: 3, total_pages: 1 } });
    const saved = vi.fn(), closed = vi.fn();
    render(<RollCallDrawer classId="c" className="JHS 1A" date="2026-12-22" onSaved={saved} onClose={closed} />);
    return { saved, closed };
  };
  const save = () => userEvent.click(screen.getByRole('button', { name: 'Save Roll Call', hidden: true }));
  const pick = async (name: string, status: string) => userEvent.click(within(await screen.findByRole('group', { name: `Attendance for ${name}`, hidden: true })).getByLabelText(status));

  it('marks no one in advance, and does not save until everyone is marked', async () => {
    const { saved } = open();
    await pick('Kofi Badu', 'Absent');
    await save();
    expect(screen.getByRole('alert', { hidden: true }).textContent).toBe('2 students are not marked yet.');
    expect(takeRollCall).not.toHaveBeenCalled();
    await pick('Ama Asare', 'Late');
    await userEvent.type(screen.getByLabelText('Arrival time for Ama Asare'), '08:20');
    await userEvent.click(screen.getByRole('button', { name: 'Mark the rest present', hidden: true }));
    await save();
    expect(takeRollCall).toHaveBeenCalledWith({ class_id: 'c', date: '2026-12-22', records: [
      { student_id: 's1', status: 'LATE', arrival_time: '08:20', note: null },
      { student_id: 's2', status: 'ABSENT', arrival_time: null, note: null },
      { student_id: 's3', status: 'PRESENT', arrival_time: null, note: null },
    ] });
    await waitFor(() => expect(saved).toHaveBeenCalled());
  });

  it('finds a student by name or number, and keeps the marks of those hidden', async () => {
    open();
    await pick('Ama Asare', 'Absent');
    const box = screen.getByLabelText('Search the class roll');
    await userEvent.type(box, 'a2');
    expect(screen.queryByText('Ama Asare')).toBeNull();
    expect(screen.getByText('2.')).toBeTruthy(); // still second on the roll
    expect((screen.getByRole('button', { name: 'Mark the rest present', hidden: true }) as HTMLButtonElement).disabled).toBe(true);
    await pick('Kofi Badu', 'Present');
    await userEvent.clear(box);
    await userEvent.type(box, 'nobody');
    expect(screen.getByText('No students found')).toBeTruthy();
    await save(); // the student still to mark is hidden: show them
    expect(screen.getByText('Yaw Danso')).toBeTruthy();
    expect((document.activeElement as HTMLInputElement).name).toBe('mark-s3');
    await userEvent.click(screen.getByRole('button', { name: 'Not marked (1)', hidden: true }));
    expect(screen.queryByText('Kofi Badu')).toBeNull();
    await pick('Yaw Danso', 'Present');
    expect(screen.getByText('Everyone is marked')).toBeTruthy();
    await save();
    expect(vi.mocked(takeRollCall).mock.calls[0][0].records.map((r) => r.status)).toEqual(['ABSENT', 'PRESENT', 'PRESENT']);
  });

  it('keeps the marks when saving fails, and asks before losing them', async () => {
    vi.mocked(takeRollCall).mockRejectedValueOnce(new ApiError('network'));
    const { saved, closed } = open();
    await pick('Kofi Badu', 'Excused');
    await userEvent.click(screen.getByRole('button', { name: 'Mark the rest present', hidden: true }));
    await save();
    expect((await screen.findByRole('alert', { hidden: true })).textContent).toContain('Unable to reach the server');
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole('status', { hidden: true }).textContent).toBe('Present 2 · Absent 0 · Late 0 · Excused 1');
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel', hidden: true }));
    expect(ask).toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });
});

describe('save and publish', () => {
  it('does not add a second announcement when only publishing failed', async () => {
    vi.mocked(saveAnnouncement).mockResolvedValue({ id: 'n1' } as AnnouncementListItem);
    vi.mocked(publishAnnouncement).mockRejectedValueOnce(new ApiError('network'));
    const saved = vi.fn();
    const session = toSession({
      id: 'u', display_name: 'Ama', role: 'SCHOOL_ADMIN', status: 'ACTIVE', must_change_password: false, administrative_scope: 'BOTH',
      school: { id: 's', name: 'S', code: 'S', school_type: 'JHS_SHS', logo_url: null }, academic_context: null,
    });
    render(<SessionContext.Provider value={session}><AnnouncementFormModal editor={{}} classes={[]} onClose={() => {}} onSaved={saved} /></SessionContext.Provider>);
    await userEvent.type(screen.getByLabelText(/^Title/), 'Break');
    await userEvent.type(screen.getByLabelText('Message'), 'Friday');
    const publishNow = () => userEvent.click(screen.getByRole('button', { name: 'Publish Now', hidden: true }));
    await publishNow();
    expect(await screen.findByText(/saved as a draft, but not published/)).toBeTruthy();
    expect(saved).not.toHaveBeenCalled();
    await publishNow();
    await waitFor(() => expect(saved).toHaveBeenCalled());
    expect(vi.mocked(saveAnnouncement).mock.calls.map(([id]) => id)).toEqual([null, 'n1']);
  });
});

describe('publishing results', () => {
  const subjects = ['Mathematics', 'Science'].map((name) => ({ id: name, subject: { id: name, name }, teacher: null, teacher_assignment_id: null }));
  const summary = (entered: number) => ({ expected: 30, entered, average: null, highest: null, lowest: null, total_max: 100, released_at: null, distribution: [] });
  const open = () => {
    const released = vi.fn();
    render(<ReleaseResultsModal yearId="y" term={{ id: 't', name: 'Term 1' }} cls={{ id: 'c', name: 'JHS 1A' }} subjects={subjects} onClose={() => {}} onReleased={released} />);
    return released;
  };
  const publish = () => screen.getByRole('button', { name: 'Publish Results', hidden: true }) as HTMLButtonElement;

  it('shows what is missing in every subject before releasing the class', async () => {
    vi.mocked(getResultsSummary).mockImplementation(async (c) => summary(c.subject_id === 'Science' ? 12 : 30));
    const released = open();
    expect(publish().disabled).toBe(true);
    expect(await screen.findByText(/1 of 2 subjects still have results missing/)).toBeTruthy();
    expect(screen.getByText('12 of 30')).toBeTruthy();
    await userEvent.click(publish());
    expect(releaseResults).toHaveBeenCalledWith({ class_id: 'c', term_id: 't' });
    await waitFor(() => expect(released).toHaveBeenCalled());
  });

  it('cannot publish when nothing is entered or the check failed', async () => {
    vi.mocked(getResultsSummary).mockResolvedValue(summary(0));
    open();
    expect(await screen.findByText('No results have been entered for this term yet.')).toBeTruthy();
    expect(publish().disabled).toBe(true);
  });
});

it('the header finds a student without putting the name in the address', async () => {
  const session = toSession({
    id: 'u', display_name: 'Ama', role: 'SCHOOL_ADMIN', status: 'ACTIVE', must_change_password: false, administrative_scope: 'BOTH',
    school: { id: 's', name: 'S', code: 'S', school_type: 'JHS_SHS', logo_url: null }, academic_context: null,
  });
  const Where = () => { const l = useLocation(); return <p data-testid="at">{l.pathname + l.search} {JSON.stringify(l.state)}</p>; };
  const { AuthContext } = await import('../../context/auth');
  render(
    <AuthContext.Provider value={{ state: { status: 'loading' }, signIn: async () => {}, signOut: async () => {}, retry: () => {}, reloadUser: async () => {} }}>
      <SessionContext.Provider value={session}><MemoryRouter><Header onMenu={() => {}} /><Where /></MemoryRouter></SessionContext.Provider>
    </AuthContext.Provider>);
  await userEvent.type(screen.getByLabelText('Find a student'), 'Mensah{Enter}');
  expect(screen.getByTestId('at').textContent).toBe('/app/students {"find":"Mensah"}');
});
