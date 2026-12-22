import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, it } from 'vitest';
import { QuickActions } from './QuickActions';

const At = () => { const { pathname, search } = useLocation(); return <output>{pathname + search}</output>; };

it.each([
  ['Add Student', '/app/students?new=1'], ['Add Teacher', '/app/teachers?new=1'], ['Create Class', '/app/classes?new=1'],
  ['Record Attendance', '/app/attendance'], ['Publish Announcement', '/app/announcements?new=1'],
])('%s leads to %s', async (name, to) => {
  render(<MemoryRouter><QuickActions /><At /></MemoryRouter>);
  await userEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
  expect(screen.getByRole('status').textContent).toBe(to);
});
