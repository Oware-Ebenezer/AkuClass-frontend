import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

afterEach(() => { vi.restoreAllMocks(); });

it('shows a message without the error text, and can try again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let broken = true;
  const Screen = () => { if (broken) throw new Error('secret: Ama Mensah'); return <p>Students</p>; };
  render(<ErrorBoundary><Screen /></ErrorBoundary>);
  expect(screen.getByRole('alert').textContent).toContain('Something went wrong');
  expect(document.body.textContent).not.toContain('Ama Mensah');
  broken = false;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByText('Students')).toBeTruthy();
});
