import { useCallback, useMemo, useState } from 'react';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { LoadingState } from '../../../components/ui/LoadingState';
import { Pagination } from '../../../components/ui/Pagination';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { getUnreadCount, listNotifications, markAllNotificationsRead, markNotificationRead } from '../../../services/notificationService';
import type { Notification } from '../../../types/notification';
import { formatDate, relativeDay } from '../../../utils/format';
import { NotificationDetail } from './NotificationDetail';
import { NotificationItem } from './NotificationItem';

const PAGE_SIZE = 15;
type Filter = 'all' | 'unread';

// Newest first, one group per calendar day.
function byDay(rows: Notification[]) {
  const groups: { key: string; label: string; items: Notification[] }[] = [];
  for (const n of rows) {
    const key = new Date(n.created_at).toLocaleDateString('en-CA');
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(n);
    else {
      const rel = relativeDay(n.created_at);
      const date = formatDate(n.created_at, { weekday: rel === 'Today' || rel === 'Yesterday' ? undefined : 'long', day: 'numeric', month: 'long', year: 'numeric' });
      groups.push({ key, label: rel === 'Today' || rel === 'Yesterday' ? `${rel} — ${date}` : date, items: [n] });
    }
  }
  return groups;
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // a notification id, or 'all'
  const [actionError, setActionError] = useState<string | null>(null);

  const params = useMemo(() => ({ page, page_size: PAGE_SIZE, unread_only: filter === 'unread' || undefined }), [page, filter]);
  const list = useAsync(useCallback(() => listNotifications(params), [params]));
  const unread = useAsync(getUnreadCount);

  const { data, error, loading, reload } = list;
  const rows = data && !error ? data.data : null;
  const active = rows?.find((n) => n.id === selectedId) ?? rows?.[0] ?? null;
  const groups = useMemo(() => (rows ? byDay(rows) : []), [rows]);
  const unreadCount = unread.data ?? 0;

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setActionError(null);
    try {
      await action();
      reload();
      unread.reload();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  };
  const markRead = (id: string) => run(id, () => markNotificationRead(id));
  const changeFilter = (f: Filter) => { setFilter(f); setPage(1); setSelectedId(null); };
  const tab = (on: boolean) => `rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${on ? 'bg-teal text-white shadow-sm' : 'text-charcoal-lighter hover:text-charcoal'}`;

  return (
    <PageContainer
      title="Notifications"
      description="Updates about assignments, announcements, students and staff that need your attention."
      eyebrow={unread.data !== null && <span className={`rounded-full px-2 py-0.5 normal-case ${unreadCount ? 'bg-orange text-charcoal' : 'bg-warm-200 text-charcoal-lighter'}`}>{unreadCount} unread</span>}
      actions={
        <Button variant="surface" disabled={unreadCount === 0 || busy === 'all'} onClick={() => run('all', markAllNotificationsRead)}>
          <Icon name="done_all" size={18} className="text-teal" />Mark all as read
        </Button>
      }
    >
      <Card className="flex items-center justify-between gap-3 p-4">
        <div className="inline-flex rounded-lg bg-warm-100 p-1" role="group" aria-label="Show">
          <button type="button" aria-pressed={filter === 'all'} className={tab(filter === 'all')} onClick={() => changeFilter('all')}>All</button>
          <button type="button" aria-pressed={filter === 'unread'} className={tab(filter === 'unread')} onClick={() => changeFilter('unread')}>Unread ({unreadCount})</button>
        </div>
        {data && !error && <span className="text-xs text-charcoal-muted">{data.pagination.total} {filter === 'unread' ? 'unread' : 'in total'}</span>}
      </Card>

      {actionError && <p role="alert" className="rounded-lg bg-danger-pale px-4 py-2 text-sm text-danger">{actionError}</p>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {loading && !data && <Card><LoadingState label="Loading notifications…" /></Card>}
          {error && <Card><ErrorState title="Unable to load notifications" message={`${error.message} Please try again.`} onRetry={reload} /></Card>}
          {rows && rows.length === 0 && (
            <Card className="flex flex-col items-center gap-3 py-16 text-center">
              <div className="flex size-20 items-center justify-center rounded-full bg-warm-100 text-teal"><Icon name="task_alt" size={44} /></div>
              <h2 className="text-xl font-semibold">{filter === 'unread' ? 'You’re all caught up' : 'No notifications yet'}</h2>
              <p className="max-w-md text-charcoal-muted">
                {filter === 'unread' ? 'Nothing unread right now. New updates will appear here.' : 'Updates about assignments, announcements, students and staff will appear here.'}
              </p>
              {filter === 'unread' && <Button variant="primary" onClick={() => changeFilter('all')}>Show all notifications</Button>}
            </Card>
          )}
          {rows && rows.length > 0 && data && (
            <div className={`flex flex-col gap-6 ${loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}`}>
              {groups.map((g, i) => (
                <section key={g.key} className="flex flex-col gap-2" aria-label={g.label}>
                  <div className="flex items-center justify-between border-b border-warm-200 pb-1">
                    <h2 className={`flex items-center gap-1 text-xs font-bold ${i === 0 ? '' : 'text-charcoal-muted'}`}>
                      <Icon name={g.label.startsWith('Today') ? 'today' : 'history'} size={18} className={i === 0 ? 'text-teal' : ''} />{g.label}
                    </h2>
                    <span className="text-[11px] text-charcoal-muted">{g.items.length} {g.items.length === 1 ? 'item' : 'items'}</span>
                  </div>
                  {g.items.map((n) => (
                    <NotificationItem key={n.id} item={n} selected={n.id === active?.id} busy={busy === n.id} onSelect={() => setSelectedId(n.id)} onMarkRead={() => markRead(n.id)} />
                  ))}
                </section>
              ))}
              {data.pagination.total_pages > 1 && (
                <Card className="p-0"><Pagination pagination={data.pagination} onPageChange={(p) => { setPage(p); setSelectedId(null); }} itemLabel="notifications" /></Card>
              )}
            </div>
          )}
        </div>
        <div className="lg:sticky lg:top-20 lg:col-span-4">
          <NotificationDetail item={active} busy={!!active && busy === active.id} onMarkRead={() => active && markRead(active.id)} />
        </div>
      </div>
    </PageContainer>
  );
}
