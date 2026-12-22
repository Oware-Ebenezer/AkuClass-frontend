import { Badge } from '../../../components/ui/Badge';
import { STATUS_LABEL, STATUS_TONE, audienceText, type ClassNames } from '../../../constants/announcement';
import type { AnnouncementStatus, Audience } from '../../../types/announcement';

export const AnnouncementStatusBadge = ({ status }: { status: AnnouncementStatus }) => <Badge dot tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;

const SHOWN = 3;
export function AudienceBadges({ audiences, classNames }: { audiences: Audience[]; classNames: ClassNames }) {
  const rest = audiences.slice(SHOWN);
  return (
    <span className="flex flex-wrap gap-1">
      {audiences.slice(0, SHOWN).map((a) => <Badge key={`${a.audience_type}:${a.target_id}`} tone={a.audience_type === 'SCHOOL' ? 'teal' : 'neutral'}>{audienceText(a, classNames)}</Badge>)}
      {rest.length > 0 && <span title={rest.map((a) => audienceText(a, classNames)).join(', ')}><Badge>+{rest.length} more</Badge></span>}
    </span>
  );
}
