import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { StatsSkeleton, TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { hasWholeClass, useSession } from '../../../context/session';
import { useAcademicYears } from '../../../hooks/useAcademicYears';
import { useAsync } from '../../../hooks/useAsync';
import { getAttendanceSession } from '../../../services/attendanceService';
import { listClasses } from '../../../services/classService';
import type { AttendanceStatus } from '../../../types';
import type { AttendanceRecord } from '../../../types/attendance';
import { formatDate, todayIso } from '../../../utils/format';
import { AttendanceFilters } from './AttendanceFilters';
import { AttendanceSummary } from './AttendanceSummary';
import { AttendanceTable } from './AttendanceTable';
import { EditRecordModal } from './EditRecordModal';
import { PrintButton } from '../../../components/print/Print';
import { RollCallDrawer } from './RollCallDrawer';
import { AttendanceSheetPrint } from './AttendanceSheetPrint';

const PAGE_SIZE = 12;

export default function AttendancePage() {
  const staff = useSession();
  const { year, isTeacher } = staff;
  const years = useAcademicYears();
  const [searchParams] = useSearchParams();
  const [classId, setClassId] = useState(searchParams.get('class_id') ?? '');
  const [date, setDate] = useState(todayIso);
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [taking, setTaking] = useState(false);
  const [editing, setEditing] = useState<AttendanceRecord | null>(null);

  const classes = useAsync(useCallback(() => listClasses({ page: 1, page_size: 100, academic_year_id: year?.id, status: 'ACTIVE' }), [year?.id]));
  // A register belongs to the class teacher (contract §7.6).
  const classList = (classes.data?.data ?? []).filter((c) => hasWholeClass(staff, c.id));
  const activeClassId = `${classId || classList[0]?.id || ''}`;
  const session = useAsync(useCallback(() => (activeClassId ? getAttendanceSession({ class_id: activeClassId, date }) : Promise.resolve(null)), [activeClassId, date]));

  const classOptions = classList.map((c) => ({ value: c.id, label: `${c.name} (${c.student_count} students)` }));
  const current = session.data && !session.error ? session.data : null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (current?.records ?? []).filter((r) => (!status || r.status === status) && (!q || r.display_name.toLowerCase().includes(q) || r.admission_number.toLowerCase().includes(q)));
  }, [current, status, search]);

  const total_pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, total_pages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const reset = (fn: () => void) => { fn(); setPage(1); };
  const error = classes.error ?? session.error;
  const className = classList.find((c) => c.id === activeClassId)?.name ?? 'this class';

  // Registers are taken from the first day of the active term. A teacher corrects those of this year's terms,
  // closed ones included; an admin those of any year. The backend checks both again (contract §10.7).
  const division = classList.find((c) => c.id === activeClassId)?.division;
  const terms = years.data?.find((y) => y.id === year?.id)?.terms.filter((t) => t.division === division && t.status !== 'PLANNED') ?? [];
  const term = terms.find((t) => t.status === 'ACTIVE');
  const inTerm = term !== undefined && date >= term.start_date;
  const mayChange = !isTeacher || terms.some((t) => date >= t.start_date);
  // A date typed by hand can be past the calendar's limit.
  const canTake = inTerm && !current && !error && !session.loading && !classes.loading && Boolean(activeClassId) && date <= todayIso();

  if (isTeacher && classes.data && !classes.error && classList.length === 0) {
    return (
      <PageContainer title="Attendance Register">
        <Card><EmptyState icon="fact_check" title="You are not a class teacher" message="The class teacher takes the daily register. If you should have one, ask your school admin." /></Card>
      </PageContainer>
    );
  }
  return (
    <PageContainer
      title="Attendance Register"
      description="View, verify, and manage daily class roll calls, arrival times, and absence excuses."
      actions={<>
        <ExportButton label="Export Register" path={`/attendance/sessions/${encodeURIComponent(current?.id ?? '')}`} fileName={`attendance ${className} ${date}`} disabled={!current} />
        <PrintButton label="Print Sheet" disabled={!current} load={() => (current ? Promise.resolve(current) : Promise.reject(new Error()))} render={(session) => <AttendanceSheetPrint session={session} />} />
        {canTake && <Button variant="primary" onClick={() => setTaking(true)}><Icon name="edit_calendar" />Take Roll Call</Button>}
      </>}
    >
      <AttendanceFilters classOptions={classOptions} classId={activeClassId} date={date} session={current} search={search} status={status}
        onClass={(id) => reset(() => setClassId(id))} onDate={(d) => reset(() => setDate(d))} onSearch={(v) => reset(() => setSearch(v))} onStatus={(s) => reset(() => setStatus(s))} />

      {(classes.loading || session.loading) && !current && !error && <><StatsSkeleton /><Card className="overflow-hidden p-0"><TableSkeleton label="Loading attendance…" /></Card></>}
      {error && <ErrorState title="Unable to load attendance" message={`${error.message} Please try again.`} onRetry={classes.error ? classes.reload : session.reload} />}
      {!error && !session.loading && !classes.loading && !current && (
        <Card><EmptyState icon="event_busy" title="No attendance recorded"
          message={`No roll call has been recorded for ${className} on ${formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' })}.${years.loading || years.error || inTerm ? '' : term ? ` Registers can be taken from the start of ${term.name}.` : ' No term is open, so registers cannot be taken.'}`}
          action={canTake ? <Button variant="primary" onClick={() => setTaking(true)}>Take Roll Call</Button> : undefined} /></Card>
      )}

      {current && (
        <>
          <AttendanceSummary session={current} />
          <Card className="overflow-hidden p-0">
            {pageRows.length === 0 ? (
              <EmptyState title="No students found" message="Try changing your search or status filter."
                action={<Button variant="primary" onClick={() => { setSearch(''); setStatus(''); setPage(1); }}>Clear Filters</Button>} />
            ) : (
              <div className={session.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                <AttendanceTable rows={pageRows} onEdit={mayChange ? setEditing : undefined} />
                <div className="border-t border-warm-200">
                  <Pagination pagination={{ page: safePage, page_size: PAGE_SIZE, total: filtered.length, total_pages }} onPageChange={setPage} itemLabel={`students in ${current.class_name}`} />
                </div>
              </div>
            )}
          </Card>
        </>
      )}
      {taking && <RollCallDrawer classId={activeClassId} className={className} date={date} onClose={() => setTaking(false)} onSaved={() => { setTaking(false); session.reload(); }} />}
      {editing && <EditRecordModal record={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); session.reload(); }} />}
    </PageContainer>
  );
}
