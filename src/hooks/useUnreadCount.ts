import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { NOTIFICATIONS_CHANGED, getUnreadCount } from '../services/notificationService';
import { useAsync } from './useAsync';

// Unread notifications for the header bell. Refreshes when read state changes, and on each
// navigation, since the contract has no push channel (no websocket) to announce new ones.
export function useUnreadCount(): number {
  const { data, reload } = useAsync(getUnreadCount);
  const { pathname } = useLocation();

  useEffect(() => {
    window.addEventListener(NOTIFICATIONS_CHANGED, reload);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, reload);
  }, [reload]);

  useEffect(() => {
    const id = setTimeout(reload, 0);
    return () => clearTimeout(id);
  }, [pathname, reload]);

  return data ?? 0;
}
