import { useCallback, useState } from 'react';
import { AttachmentList } from '../../../components/ui/AttachmentList';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { canChange, type ClassNames } from '../../../constants/announcement';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { archiveAnnouncement, getAnnouncement, publishAnnouncement } from '../../../services/announcementService';
import type { AnnouncementDetail } from '../../../types/announcement';
import { formatDate, formatTimeOfDay } from '../../../utils/format';
import { AnnouncementStatusBadge, AudienceBadges } from './AnnouncementBadges';

interface Props { classNames: ClassNames; id: string | null; version: number; onChanged: () => void; onEdit: (a: AnnouncementDetail) => void; }

export function AnnouncementPreview({ classNames, id, version, onChanged, onEdit }: Props) {
  const { data, error, loading, reload } = useAsync(useCallback((): Promise<AnnouncementDetail | null> => (id ? getAnnouncement(id) : Promise.resolve(null)), [id]), version);
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setActionError(null);
    try { await fn(); onChanged(); }
    catch (e) { setActionError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  };

  if (!id) return <Card><EmptyState icon="campaign" title="No announcement selected" message="Choose an announcement to preview it here." /></Card>;
  if (loading && !data) return <Card><TextSkeleton label="Loading announcement…" lines={6} /></Card>;
  if (error) return <Card><ErrorState title="Unable to load this announcement" message={`${error.message} Please try again.`} onRetry={reload} /></Card>;
  if (!data) return null;
  const when = data.published_at ?? data.created_at;

  return (
    <Card className="space-y-4 p-0 lg:sticky lg:top-20">
      <div className="space-y-3 border-b border-warm-200 p-5">
        <div className="flex flex-wrap items-center gap-2"><AnnouncementStatusBadge status={data.status} /><AudienceBadges audiences={data.audiences} classNames={classNames} /></div>
        <h2 className="text-xl leading-7 font-bold">{data.title}</h2>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
          <span className="flex items-center gap-2"><Avatar name={data.author.display_name} size={24} /><b className="text-charcoal">{data.author.display_name}</b></span>
          <span className="flex items-center gap-1"><Icon name="calendar_today" size={14} />{data.published_at ? 'Published' : 'Drafted'} {formatDate(when)} · {formatTimeOfDay(when)}</span>
        </div>
      </div>
      <div className="max-h-[360px] space-y-4 overflow-y-auto px-5">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{data.content}</p>
        {data.attachments.length > 0 && (
          <div className="space-y-2 border-t border-warm-200 pt-3">
            <div className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-charcoal-muted uppercase"><Icon name="attachment" size={16} />Attachments ({data.attachments.length})</div>
            <AttachmentList files={data.attachments} />
          </div>
        )}
      </div>
      {!canChange(data, session) ? !session.isTeacher && (
        <div className="p-4 pt-0"><ReadOnlyNote>Addressed to more than {session.divisions[0]}, so only an admin who manages both divisions can change it.</ReadOnlyNote></div>
      ) : <div className="flex flex-wrap items-center justify-end gap-2 border-t border-warm-200 bg-warm-100/60 p-4">
        {actionError && <p role="alert" className="mr-auto text-xs text-danger">{actionError}</p>}
        {data.status === 'PUBLISHED' && <Button variant="surface" disabled={busy} onClick={() => run(() => archiveAnnouncement(data.id))}><Icon name="archive" size={18} className="text-charcoal-muted" />Archive</Button>}
        {data.status === 'DRAFT' && <Button variant="primary" disabled={busy} onClick={() => run(() => publishAnnouncement(data.id))}><Icon name="publish" size={18} />{busy ? 'Publishing…' : 'Publish'}</Button>}
        <Button variant="surface" disabled={busy} onClick={() => onEdit(data)}><Icon name="edit_note" size={18} className="text-charcoal-muted" />Edit</Button>
      </div>}
    </Card>
  );
}
