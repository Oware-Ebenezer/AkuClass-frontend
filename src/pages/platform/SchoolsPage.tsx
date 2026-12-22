import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { Select } from '../../components/ui/Select';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { Table, type Column } from '../../components/ui/Table';
import { SCHOOL_TYPES, SCHOOL_TYPE_LABEL } from '../../constants/platform';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { listSchools } from '../../services/platformService';
import type { SchoolType } from '../../types/auth';
import type { SchoolListItem, SchoolListParams, SchoolStatus } from '../../types/platform';
import { formatDate } from '../../utils/format';
import { SchoolStatusBadge } from './SchoolBadges';
import { SchoolFormModal } from './SchoolFormModal';

const PAGE_SIZE = 10;
const statuses = [{ value: '', label: 'All Statuses' }, { value: 'ACTIVE', label: 'Active' }, { value: 'SUSPENDED', label: 'Suspended' }];
const to = (s: SchoolListItem) => `/platform/schools/${encodeURIComponent(s.id)}`;
const columns: Column<SchoolListItem>[] = [
  { key: 'school', header: 'School', render: (s) => <><Link to={to(s)} className="font-semibold hover:text-teal">{s.name}</Link><span className="block text-xs text-charcoal-muted">{s.code}</span></> },
  { key: 'type', header: 'Divisions', className: 'whitespace-nowrap', render: (s) => SCHOOL_TYPE_LABEL[s.school_type] },
  { key: 'students', header: 'Students', render: (s) => s.counts.students.toLocaleString() },
  { key: 'teachers', header: 'Teachers', render: (s) => s.counts.teachers.toLocaleString() },
  { key: 'admins', header: 'Active Admins', render: (s) => (s.counts.active_admins ? s.counts.active_admins : <span className="font-semibold text-danger">None</span>) },
  { key: 'added', header: 'Added', className: 'whitespace-nowrap', render: (s) => formatDate(s.created_at) },
  { key: 'status', header: 'Status', className: 'whitespace-nowrap', render: (s) => <SchoolStatusBadge status={s.status} /> },
  { key: 'actions', header: 'Actions', className: 'text-right', render: (s) => <Link to={to(s)} aria-label={`Open ${s.name}`} className="rounded-md bg-teal-pale px-3 py-1 text-[11px] font-bold text-teal-dark transition-colors hover:bg-teal hover:text-white">Open</Link> },
];

export default function SchoolsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useSearchParams();
  const [filters, setFilters] = useState({ search: '', status: '', school_type: '' });
  const [page, setPage] = useState(1);
  // The dashboard links here with ?new=1.
  const adding = query.get('new') === '1';
  const search = useDebouncedValue(filters.search.trim(), 300);
  const params = useMemo<SchoolListParams>(() => ({
    page, page_size: PAGE_SIZE, search: search || undefined, status: (filters.status || undefined) as SchoolStatus | undefined, school_type: (filters.school_type || undefined) as SchoolType | undefined,
  }), [page, search, filters.status, filters.school_type]);
  const { data, error, loading, reload } = useAsync(useCallback(() => listSchools(params), [params]));
  const rows = data && !error ? data.data : null;
  const filtered = Object.values(filters).some(Boolean);
  const change = (patch: Partial<typeof filters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const clear = () => change({ search: '', status: '', school_type: '' });

  return (
    <PageContainer title="Schools" description="Open a school on AkuClass, and give it the admins who run it."
      actions={<Button variant="primary" onClick={() => setQuery({ new: '1' }, { replace: true })}><Icon name="add" />Add School</Button>}>
      <Card className="grid grid-cols-1 items-center gap-2 p-4 sm:grid-cols-2 lg:grid-cols-12">
        <Input filled icon="search" aria-label="Search schools" placeholder="Search by name or code..." className="lg:col-span-6" value={filters.search} onChange={(e) => change({ search: e.target.value })} />
        <Select filled aria-label="Divisions" className="lg:col-span-2" options={[{ value: '', label: 'All Divisions' }, ...SCHOOL_TYPES]} value={filters.school_type} onChange={(e) => change({ school_type: e.target.value })} />
        <Select filled aria-label="Status" className="lg:col-span-2" options={statuses} value={filters.status} onChange={(e) => change({ status: e.target.value })} />
        <button type="button" onClick={clear} className="h-10 rounded-lg text-xs font-semibold text-charcoal-lighter hover:bg-warm-100 hover:text-charcoal lg:col-span-2">Clear Filters</button>
      </Card>
      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading schools…" avatar={false} />}
        {error && <ErrorState title="Unable to load schools" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows?.length === 0 && <EmptyState icon="apartment" title={filtered ? 'No schools found' : 'No schools yet'} message={filtered ? 'Try changing your search or filters.' : 'Add the first school to get started.'} />}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <Table columns={columns} rows={rows} getRowKey={(s) => s.id} />
            <Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="schools" />
          </div>
        )}
      </Card>
      {adding && <SchoolFormModal onClose={() => setQuery({}, { replace: true })} onSaved={(id) => void navigate(`/platform/schools/${encodeURIComponent(id)}`)} />}
    </PageContainer>
  );
}
