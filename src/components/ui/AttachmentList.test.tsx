import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, apiGet } from '../../services/apiClient';
import { AttachmentList } from './AttachmentList';

vi.mock('../../services/apiClient', async (original) => ({ ...(await original<typeof import('../../services/apiClient')>()), USE_FIXTURES: false, apiGet: vi.fn() }));
afterEach(() => vi.restoreAllMocks());

const files = [{ id: 'a1', file_id: 'f/1', file_name: 'Circular.pdf', file_size: 1000, file_type: 'application/pdf' }];
const click = () => userEvent.click(screen.getByRole('button', { name: 'Download Circular.pdf' }));

it('asks for a new link at each download and opens it without exposing the app', async () => {
  const opened: HTMLAnchorElement[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { opened.push(this); });
  vi.mocked(apiGet).mockResolvedValue({ url: 'https://files.example/x?sig=1', expires_at: '' });
  render(<AttachmentList files={files} />);
  await click(); await click();
  expect(apiGet).toHaveBeenCalledTimes(2);
  expect(apiGet).toHaveBeenCalledWith('/files/f%2F1/download');
  expect(opened[0]).toMatchObject({ href: 'https://files.example/x?sig=1', download: 'Circular.pdf', target: '_blank', rel: 'noopener noreferrer' });
});

it('refuses an unsafe link and shows why a download failed', async () => {
  const open = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.mocked(apiGet).mockResolvedValueOnce({ url: 'javascript:alert(1)', expires_at: '' }).mockRejectedValueOnce(new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'File was not found.'));
  render(<AttachmentList files={files} />);
  await click();
  expect((await screen.findByRole('alert')).textContent).toBe('This file cannot be downloaded.');
  await click();
  expect(await screen.findByText('File was not found.')).toBeTruthy();
  expect(open).not.toHaveBeenCalled();
});
