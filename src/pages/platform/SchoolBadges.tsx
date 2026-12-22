import { Badge } from '../../components/ui/Badge';
import { SCHOOL_STATUS_LABEL } from '../../constants/platform';
import type { SchoolStatus } from '../../types/platform';

export const SchoolStatusBadge = ({ status }: { status: SchoolStatus }) => <Badge dot tone={status === 'ACTIVE' ? 'teal' : 'danger'}>{SCHOOL_STATUS_LABEL[status]}</Badge>;
