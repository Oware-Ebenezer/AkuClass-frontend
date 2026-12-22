import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { kindOf, linkOf } from '../../../constants/notification';
import { useSession } from '../../../context/session';
import type { Notification } from '../../../types/notification';
import { formatDate, formatTime, timeAgo } from '../../../utils/format';

interface Props { item: Notification | null; busy: boolean; onMarkRead: () => void; }

const Label = ({ children }: { children: string }) => <span className="text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">{children}</span>;

export function NotificationDetail({ item, busy, onMarkRead }: Props) {
  const navigate = useNavigate();
  const { isTeacher } = useSession();
  if (!item) {
    return (
      <Card className="flex flex-col items-center gap-2 py-12 text-center">
        <Icon name="quick_reference" size={32} className="text-charcoal-muted" />
        <p className="text-charcoal-muted">Select a notification to see it in full.</p>
      </Card>
    );
  }
  const kind = kindOf(item.reference_type);
  const link = linkOf(item, isTeacher);
  const unread = !item.read_at;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-warm-200 pb-3">
        <div className="flex items-center gap-2">
          <Icon name="quick_reference" size={20} className="text-teal" />
          <h2 className="text-lg font-semibold">Notification</h2>
        </div>
        <Badge tone={unread ? 'orange' : 'neutral'}>{unread ? 'Unread' : 'Read'}</Badge>
      </div>

      <div><Label>Type</Label><p className="mt-0.5 flex items-center gap-1 font-semibold"><Icon name={kind.icon} size={16} className="text-teal" />{kind.label}</p></div>
      <div><Label>Title</Label><h3 className="mt-0.5 text-lg leading-snug font-semibold">{item.title}</h3></div>
      <div>
        <Label>Received</Label>
        <p className="mt-0.5">{formatDate(item.created_at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, {formatTime(item.created_at)} <span className="text-charcoal-muted">({timeAgo(item.created_at)})</span></p>
        {item.read_at && <p className="text-xs text-charcoal-muted">Read {formatDate(item.read_at, { day: 'numeric', month: 'short' })}, {formatTime(item.read_at)}</p>}
      </div>
      <div><Label>Message</Label><p className="mt-1 rounded-lg bg-warm-100 p-3 leading-relaxed">{item.message}</p></div>

      <div className="flex flex-col gap-2 pt-1">
        {link && (
          <Button variant="primary" className="h-10 justify-center" onClick={() => navigate(link)}>
            {kind.action ?? 'Open'}<Icon name="launch" size={18} />
          </Button>
        )}
        {unread && (
          <Button variant="surface" className="justify-center" disabled={busy} onClick={onMarkRead}>
            <Icon name="check_circle" size={16} className="text-teal" />Mark as read
          </Button>
        )}
      </div>
    </Card>
  );
}
