import { Link } from 'react-router-dom';
import { Badge } from '../../../components/ui/Badge';
import { Icon } from '../../../components/ui/Icon';
import { kindOf, linkOf } from '../../../constants/notification';
import { useSession } from '../../../context/session';
import type { Notification } from '../../../types/notification';
import { formatTime, timeAgo } from '../../../utils/format';

interface Props { item: Notification; selected: boolean; busy: boolean; onSelect: () => void; onMarkRead: () => void; }

export function NotificationItem({ item, selected, busy, onSelect, onMarkRead }: Props) {
  const kind = kindOf(item.reference_type);
  const { isTeacher } = useSession();
  const link = linkOf(item, isTeacher);
  const unread = !item.read_at;

  return (
    <article
      className={`relative cursor-pointer rounded-xl border border-warm-200 bg-surface p-4 shadow-sm transition-shadow hover:shadow-md ${unread ? 'border-l-4 border-l-orange' : 'opacity-90 hover:opacity-100'} ${selected ? 'ring-2 ring-teal' : ''}`}
      onClick={onSelect}
    >
      <div className="flex items-start gap-4">
        <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${unread ? 'bg-orange-pale text-charcoal' : 'bg-warm-100 text-charcoal-muted'}`}>
          <Icon name={kind.icon} size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={unread ? kind.tone : 'neutral'}>{kind.label}</Badge>
              {unread && <span className="size-2 rounded-full bg-orange" aria-label="Unread" />}
              <span className="text-[11px] text-charcoal-muted">{timeAgo(item.created_at)} • {formatTime(item.created_at)}</span>
            </div>
            {unread && (
              <button
                type="button" title="Mark as read" aria-label={`Mark “${item.title}” as read`} disabled={busy}
                className="rounded p-1 text-charcoal-muted hover:bg-warm-100 hover:text-teal disabled:opacity-50"
                onClick={(e) => { e.stopPropagation(); onMarkRead(); }}
              >
                <Icon name="mark_email_read" size={18} />
              </button>
            )}
          </div>
          {/* Clicking the title selects the item; the button is the keyboard route to the detail panel. */}
          <h2 className="mt-1 truncate text-base font-semibold">
            <button type="button" className="max-w-full truncate text-left focus-visible:outline-2 focus-visible:outline-teal" onClick={(e) => { e.stopPropagation(); onSelect(); }}>{item.title}</button>
          </h2>
          <p className="mt-1 line-clamp-2 text-charcoal-muted">{item.message}</p>
          {link && kind.action && (
            <Link to={link} onClick={(e) => e.stopPropagation()} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal hover:text-teal-dark">
              {kind.action}<Icon name="arrow_forward" size={16} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
