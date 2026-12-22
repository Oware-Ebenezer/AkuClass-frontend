import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { ApiError } from '../../services/apiClient';
import { SignInDetailsModal } from '../SignInDetailsModal';
import { ActionMenu } from './ActionMenu';
import { ConfirmModal } from './ConfirmModal';

function Page({ confirm }: { confirm: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ActionMenu label="More actions for JHS 1A" actions={[{ label: 'Edit class', icon: 'edit', run: () => {} }, { label: 'Make inactive', icon: 'block', run: () => setOpen(true) }]} />
      {open && <ConfirmModal title="Make inactive?" confirm="Make Inactive" onConfirm={confirm} onClose={() => setOpen(false)}>Sure?</ConfirmModal>}
    </>
  );
}

it('works from the keyboard, shows why a change was refused, and returns focus', async () => {
  render(<Page confirm={async () => { throw new ApiError('conflict', 409, 'CONFLICT', 'This class still has active students.'); }} />);
  const button = screen.getByRole('button', { name: 'More actions for JHS 1A' });
  await userEvent.click(button);
  expect(document.activeElement?.textContent).toContain('Edit class');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(document.activeElement).toBe(button);

  await userEvent.click(button);
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await userEvent.click(screen.getByRole('button', { name: 'Make Inactive' }));
  expect((await screen.findByRole('alert')).textContent).toBe('This class still has active students.');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(button);
});

it('asks before losing a temporary password that was not kept', async () => {
  const onClose = vi.fn();
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(<SignInDetailsModal title="Teacher added" note="" account={{ username: 'u', temporary_password: 'p' }} slipTitle="" name="" facts={[]} onClose={onClose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Done' }));
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(ask).toHaveBeenCalledTimes(2);
  expect(onClose).not.toHaveBeenCalled();
});
