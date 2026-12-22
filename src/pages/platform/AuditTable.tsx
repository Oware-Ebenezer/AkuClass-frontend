import { Badge } from '../../components/ui/Badge';
import { Table, type Column } from '../../components/ui/Table';
import { OUTCOME, actionLabel } from '../../constants/platform';
import type { AuditEntry } from '../../types/platform';
import { formatDate, formatTimeOfDay } from '../../utils/format';

const ROLE: Record<string, string> = { SUPER_ADMIN: 'Super Admin', SCHOOL_ADMIN: 'School admin', TEACHER: 'Teacher', STUDENT: 'Student' };
const small = 'block text-xs text-charcoal-muted';

const columns: Column<AuditEntry>[] = [
  { key: 'when', header: 'When', className: 'whitespace-nowrap', render: (e) => <>{formatDate(e.created_at)}<span className={small}>{formatTimeOfDay(e.created_at)}</span></> },
  { key: 'who', header: 'Who', className: 'whitespace-nowrap', render: (e) => (e.actor ? <><b className="font-semibold">{e.actor.display_name}</b><span className={small}>{ROLE[e.actor.role]}</span></> : 'Not signed in') },
  { key: 'school', header: 'School', render: (e) => e.school?.name ?? 'AkuClass' },
  { key: 'action', header: 'Action', render: (e) => <>{actionLabel(e.action)}{e.fields.length > 0 && <span className={`${small} max-w-xs`}>Fields: {e.fields.map((f) => f.replaceAll('_', ' ')).join(', ')}</span>}</> },
  { key: 'result', header: 'Result', className: 'whitespace-nowrap', render: (e) => <><Badge tone={OUTCOME[e.outcome].tone}>{OUTCOME[e.outcome].label}</Badge>{e.error_code && <span className={`${small} mt-1`}>{e.error_code}</span>}</> },
  { key: 'reference', header: 'Reference', render: (e) => <span className="text-xs text-charcoal-muted"><span className="font-mono whitespace-nowrap select-all">{e.request_id}</span>{e.ip_address && <span className="block">From {e.ip_address}</span>}</span> },
];

/** `brief` leaves out what matters only when tracing one request. */
export const AuditTable = ({ rows, brief }: { rows: AuditEntry[]; brief?: boolean }) => (
  <Table columns={brief ? columns.filter((c) => c.key !== 'reference') : columns} rows={rows} getRowKey={(e) => e.id} />
);
