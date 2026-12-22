import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { expect, it } from 'vitest';
import { Modal } from './Modal';

function Page() {
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)}>Edit</button>{open && <Modal open title="Edit grade" onClose={() => setOpen(false)}>Body</Modal>}</>;
}

it('stays open once opened, and returns focus to its opener when closed', async () => {
  render(<StrictMode><Page /></StrictMode>);
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
  await act(() => new Promise((r) => setTimeout(r, 20))); // let any stray close event arrive
  expect(screen.getByRole('dialog')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edit' }));
});
