import type { PaginatedResponse } from '../types/api';
import type { Notification, NotificationListParams, UnreadCount } from '../types/notification';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGet, apiGetPage, apiPatch, apiPost } from './apiClient';

const fx = () => import('./fixtures/notifications');

// Fired after anything changes read state, so the header bell refreshes its count.
export const NOTIFICATIONS_CHANGED = 'akuclass:notifications-changed';
const announce = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));

export async function listNotifications(params: NotificationListParams): Promise<PaginatedResponse<Notification>> {
  if (USE_FIXTURES) return (await fx()).queryNotifications(params);
  return apiGetPage<Notification>(`/me/notifications${toQuery(params)}`);
}

export async function getUnreadCount(): Promise<number> {
  if (USE_FIXTURES) return (await fx()).unreadCount();
  return (await apiGet<UnreadCount>('/me/notifications/unread-count', { background: true })).count;
}

export async function markNotificationRead(id: string): Promise<void> {
  if (USE_FIXTURES) await (await fx()).markRead(id);
  else await apiPatch<unknown>(`/notifications/${encodeURIComponent(id)}/read`, {});
  announce();
}

export async function markAllNotificationsRead(): Promise<void> {
  if (USE_FIXTURES) await (await fx()).markAllRead();
  else await apiPost<unknown>('/me/notifications/read-all', {});
  announce();
}
