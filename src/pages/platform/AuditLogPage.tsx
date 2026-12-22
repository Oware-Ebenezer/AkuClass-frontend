import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { Select } from '../../components/ui/Select';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { OUTCOME } from '../../constants/platform';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { listAuditLogs, listSchools } from '../../services/platformService';
import type { AuditListParams, AuditOutcome } from '../../types/platform';
import { todayIso } from '../../utils/format';
import { fetchAllPages } from '../../utils/query';
import { AuditTable } from './AuditTable';

const PAGE_SIZE = 20;
const outcomes = [{ value: '', label: 'All Results' }, ...(Object.keys(OUTCOME) as AuditOutcome[]).map((value) => ({ value, label: OUTCOME[value].label }))];
const none = { school_id: '', actor_user_id: '', outcome: '', request_id: '', from: '', to: '' };
const allSchools = () => fetchAllPages((page, page_size) => listSchools({ page, page_size }));

export default function AuditLogPage() {
  // A school or an admin links here with its id.
  const [link, setLink] = useSearchParams();
  const [filters, setFilters] = useState({ ...none, school_id: link.get('school_id') ?? '', actor_user_id: link.get('actor_user_id') ?? '' });
  const [page, setPage] = useState(1);
  const reference = useDebouncedValue(filters.request_id.trim(), 300);
  const change = (patch: Partial<typeof none>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const clear = () => { change(none); setLink({}, { replace: true }); };

  const { school_id, actor_user_id, outcome, from, to } = filters;
  const params = useMemo<AuditListParams>(() => ({
    page, page_size: PAGE_SIZE, school_id: school_id || undefined, actor_user_id: actor_user_id || undefined, outcome: (outcome || undefined) as AuditOutcome | undefined,
    request_id: reference || undefined, from: from || undefined, to: to || undefined,
  }), [page, school_id, actor_user_id, outcome, reference, from, to]);
  const schools = useAsync(allSchools);
  const { data, error, loading, reload } = useAsync(useCallback(() => listAuditLogs(params), [params]));
  const rows = data && !error ? data.data : null;
  const filtered = Object.values(filters).some(Boolean);
  const today = todayIso();

  return (
    <PageContainer title="Audit Log" description="Who did what on AkuClass, when, and whether it worked. Entries are kept for 24 months. The values entered are never recorded.">
      <Card className="space-y-3 p-4">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <Select filled label="School" className="lg:col-span-3" options={[{ value: '', label: 'All Schools' }, ...(schools.data ?? []).map((s) => ({ value: s.id, label: s.name }))]} value={school_id} onChange={(e) => change({ school_id: e.target.value })} />
          <Select filled label="Result" className="lg:col-span-2" options={outcomes} value={outcome} onChange={(e) => change({ outcome: e.target.value })} />
          <Input filled label="From" type="date" className="lg:col-span-2" max={to || today} value={from} onChange={(e) => change({ from: e.target.value })} />
          <Input filled label="To" type="date" className="lg:col-span-2" min={from} max={today} value={to} onChange={(e) => change({ to: e.target.value })} />
          <Input filled label="Reference" className="lg:col-span-3" placeholder="From an error message" value={filters.request_id} onChange={(e) => change({ request_id: e.target.value })} />
        </div>
        {filtered && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
            <span>{actor_user_id && (rows?.[0]?.actor ? `Only what ${rows[0].actor.display_name} did.` : 'Only what one person did.')}</span>
            <button type="button" onClick={clear} className="font-semibold text-teal hover:text-teal-dark">Clear Filters</button>
          </div>
        )}
      </Card>
      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading the audit log…" avatar={false} />}
        {error && <ErrorState title="Unable to load the audit log" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows?.length === 0 && <EmptyState title="No entries found" message={filtered ? 'Try changing your filters.' : 'What people do on AkuClass appears here.'} action={filtered ? <Button variant="primary" onClick={clear}>Clear Filters</Button> : undefined} />}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <AuditTable rows={rows} />
            <Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="entries" />
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
