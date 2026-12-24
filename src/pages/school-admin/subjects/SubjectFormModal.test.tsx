import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { SessionContext, toSession } from '../../../context/session';
import { createSubject, updateSubject } from '../../../services/subjectService';
import type { AdministrativeScope, SchoolType } from '../../../types/auth';
import type { SubjectListItem } from '../../../types/subject';
import { SubjectFormModal } from './SubjectFormModal';

vi.mock('../../../services/subjectService');
beforeEach(() => vi.clearAllMocks());

const open = (school_type: SchoolType, administrative_scope: AdministrativeScope, subject?: SubjectListItem) => render(
  <SessionContext.Provider value={toSession({
    id: 'u', display_name: 'Ama', role: 'SCHOOL_ADMIN', status: 'ACTIVE', must_change_password: false, administrative_scope,
    school: { id: 's', name: 'S', code: 'S', school_type, logo_url: null }, academic_context: null,
  })}>
    <SubjectFormModal subject={subject} onClose={() => {}} onSaved={() => {}} />
  </SessionContext.Provider>);
const save = () => userEvent.click(screen.getByRole('button', { name: /^Save/ }));

it('saves a JHS subject with only its name', async () => {
  open('JHS', 'JHS');
  expect(screen.queryByLabelText('School level')).toBeNull();
  expect(screen.queryByLabelText('Category')).toBeNull();
  await userEvent.type(screen.getByLabelText(/Subject name/), 'French');
  await save();
  expect(createSubject).toHaveBeenCalledWith({ name: 'French', code: null, level: 'JHS', category: 'CORE', description: null });
});

it.each([['SHS', 'SHS'], ['JHS_SHS', 'SHS']] as const)('offers categories but no level in a %s school with scope %s', (type, scope) => {
  open(type, scope);
  expect(screen.getByLabelText('Category')).toBeTruthy();
  expect(screen.queryByLabelText('School level')).toBeNull();
});

it('lets an admin of both divisions choose one, and shows categories only for SHS', async () => {
  open('JHS_SHS', 'BOTH');
  const level = screen.getByLabelText<HTMLSelectElement>('School level');
  expect([...level.options].map((o) => o.text)).toEqual(['JHS', 'SHS']);
  expect(screen.queryByLabelText('Category')).toBeNull();
  await userEvent.type(screen.getByLabelText(/Subject name/), 'Economics');
  await userEvent.selectOptions(level, 'SHS');
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'BUSINESS');
  await userEvent.selectOptions(level, 'JHS'); // an elective category must not stay behind
  await save();
  expect(createSubject).toHaveBeenCalledWith(expect.objectContaining({ level: 'JHS', category: 'CORE' }));
});

it('can remove a code', async () => {
  open('SHS', 'SHS', { id: 'x', name: 'Physics', code: 'PHY', level: 'SHS', category: 'SCIENCE', description: null, class_count: 0, status: 'ACTIVE' });
  await userEvent.clear(screen.getByLabelText(/Subject code/));
  await save();
  expect(updateSubject).toHaveBeenCalledWith('x', { code: null });
});
