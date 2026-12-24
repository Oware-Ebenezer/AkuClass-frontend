import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SignInDetailsModal } from '../../../components/SignInDetailsModal';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Badge } from '../../../components/ui/Badge';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { listSubjects } from '../../../services/subjectService';
import { subjectOptions } from '../../../utils/subjects';
import { getTeacherCounts, listTeachers } from '../../../services/teacherService';
import type { TeacherCreateResult, TeacherListParams } from '../../../types/teacher';
import { TeacherFilters, type TeacherFilterState } from './TeacherFilters';
import { TeacherFormModal } from './TeacherFormModal';
import { TeacherSummaryBand } from './TeacherSummaryBand';
import { TeachersTable } from './TeachersTable';

const PAGE_SIZE = 10;
const initialFilters: TeacherFilterState = { search: '', level: '', subject_id: '', status: '' };

export default function TeachersPage() {
  const { divisions, year } = useSession();
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  // The dashboard links here with ?new=1 to open the Add Teacher form.
  const [query, setQuery] = useSearchParams();
  const [adding, setAdding] = useState(() => query.get('new') === '1');
  useEffect(() => { if (query.has('new')) setQuery({}, { replace: true }); }, [query, setQuery]);
  const [created, setCreated] = useState<TeacherCreateResult | null>(null);
  const search = useDebouncedValue(filters.search.trim(), 300);

  const params = useMemo<TeacherListParams>(() => ({
    page, page_size: PAGE_SIZE, search: search || undefined, level: filters.level || undefined, subject_id: filters.subject_id || undefined,
    status: filters.status || undefined, academic_year_id: year?.id,
  }), [page, search, filters.level, filters.subject_id, filters.status, year?.id]);

  const teachers = useAsync(useCallback(() => listTeachers(params), [params]));
  const counts = useAsync(useCallback(() => getTeacherCounts(year?.id), [year?.id]));
  const subjects = useAsync(listSubjects);

  const hasFilters = Boolean(filters.search || filters.level || filters.subject_id || filters.status);
  const clear = () => { setFilters(initialFilters); setPage(1); };
  const change = (patch: Partial<TeacherFilterState>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };

  const { data, error, loading, reload } = teachers;
  const rows = data && !error ? data.data : null;
  const c = counts.data;
  const changed = () => { reload(); counts.reload(); };

  return (
    <PageContainer
      title="Teachers"
      description="Manage teaching staff profiles, subject allocations, class assignments, and active status."
      actions={<>
        <ExportButton label="Export Staff List" path="/teachers" filters={params} fileName="teachers" />
        <Button variant="primary" onClick={() => setAdding(true)}><Icon name="person_add" />Add Teacher</Button>
      </>}
    >
      {c && <TeacherSummaryBand counts={c} />}
      <TeacherFilters value={filters} subjectOptions={subjectOptions(subjects.data ?? [])} onChange={change} onClear={clear} />

      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-sm font-semibold">{data && !error ? `${data.pagination.total} teachers` : 'Teachers'}</span>
        {c && divisions.length > 1 && <><Badge dot tone="teal">Active: {c.active}</Badge><Badge dot tone="neutral">Inactive: {c.inactive}</Badge><Badge dot tone="danger">Suspended: {c.suspended}</Badge></>}
      </div>

      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading teachers…" />}
        {error && <ErrorState title="Unable to load teachers" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows && rows.length === 0 && (
          <EmptyState title="No teachers found" message="Try changing your search or filters."
            action={hasFilters ? <Button variant="primary" onClick={clear}>Clear Filters</Button> : undefined} />
        )}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <TeachersTable rows={rows} onChanged={changed} />
            <div className="border-t border-warm-200">
              <Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="teachers" />
            </div>
          </div>
        )}
      </Card>
      {adding && <TeacherFormModal onClose={() => setAdding(false)} onSaved={(result) => { setAdding(false); setCreated(result ?? null); changed(); }} />}
      {created && (
        <SignInDetailsModal title="Teacher added" note={`Share these sign-in details with ${created.teacher.display_name}. They must choose a new password at the first sign-in.`} account={created.account}
          slipTitle="Teacher Sign-in Slip" name={created.teacher.display_name} facts={[['Teacher', created.teacher.display_name], ['Staff No.', created.teacher.staff_number]]} onClose={() => setCreated(null)} />
      )}
    </PageContainer>
  );
}
