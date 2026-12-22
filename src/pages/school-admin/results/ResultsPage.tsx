import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getGradingSettings } from '../../../services/settingsService';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Badge } from '../../../components/ui/Badge';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { Select } from '../../../components/ui/Select';
import { hasSubject, hasWholeClass, useSession } from '../../../context/session';
import { useAcademicYears } from '../../../hooks/useAcademicYears';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getClassSubjects, listClasses } from '../../../services/classService';
import { getResultsSummary, listResults } from '../../../services/resultService';
import type { PaginatedResponse } from '../../../types/api';
import type { ClassListItem, ClassSubject } from '../../../types/class';
import type { ResultContext, ResultEntryFilter, ResultRow, ResultsSummary } from '../../../types/result';
import { formatDate } from '../../../utils/format';
import { CorrectionsModal } from './CorrectionsModal';
import { EnterResultModal } from './EnterResultModal';
import { GradeDistribution } from './GradeDistribution';
import { ResultContextBar } from './ResultContextBar';
import { ReleaseResultsModal } from './ReleaseResultsModal';
import { ResultMetrics } from './ResultMetrics';
import { ResultsTable } from './ResultsTable';

const PAGE_SIZE = 10;
const TERM_NOTE = { PLANNED: ' (not started)', ACTIVE: '', CLOSED: ' (closed)' } as const;
const entryOptions = [{ value: '', label: 'All learners' }, { value: 'ENTERED', label: 'Entered' }, { value: 'PENDING', label: 'Not entered' }];

export default function ResultsPage() {
  const session = useSession();
  const { year: activeYear, isTeacher } = session;
  const [link] = useSearchParams(); // other screens link here with a class and a subject
  const years = useAcademicYears();
  const grading = useAsync(getGradingSettings);
  const noGrading = !grading.loading && !grading.error && !grading.data; // a new school has to save them first (contract §9.27)
  const [chosenYearId, setYearId] = useState('');
  const [chosenTermId, setTermId] = useState('');
  const [classId, setClassId] = useState(link.get('class_id') ?? '');
  const [csId, setCsId] = useState('');
  const [search, setSearch] = useState('');
  const [entry, setEntry] = useState<ResultEntryFilter | ''>('');
  const [page, setPage] = useState(1);
  const [releasing, setReleasing] = useState(false);
  const [reading, setReading] = useState<ResultRow | null>(null);
  const [editing, setEditing] = useState<ResultRow | null>(null);
  const q = useDebouncedValue(search.trim(), 300);

  const year = years.data?.find((y) => y.id === (chosenYearId || activeYear?.id)) ?? years.data?.[0];
  const yearId = year?.id ?? '';

  const classes = useAsync(useCallback((): Promise<PaginatedResponse<ClassListItem> | null> => (yearId ? listClasses({ page: 1, page_size: 100, academic_year_id: yearId, status: 'ACTIVE' }) : Promise.resolve(null)), [yearId]));
  const classList = classes.data?.data ?? [];
  const activeClass = classList.find((c) => c.id === classId) ?? classList[0];
  const activeClassId = `${activeClass?.id ?? ''}`;
  // JHS and SHS have their own terms, so the choice follows the class (contract §9.6).
  const terms = (year?.terms ?? []).filter((t) => t.division === activeClass?.division);
  const term = terms.find((t) => t.id === chosenTermId) ?? terms.find((t) => t.status === 'ACTIVE') ?? terms.filter((t) => t.status === 'CLOSED').at(-1) ?? terms[0];
  const termId = `${term?.id ?? ''}`;
  const subjects = useAsync(useCallback((): Promise<ClassSubject[]> => (activeClassId ? getClassSubjects(activeClassId, yearId) : Promise.resolve([])), [activeClassId, yearId]));
  // A class teacher reads every subject; a subject teacher only their own (contract §7.6).
  const subjectList = (subjects.data ?? []).filter((s) => hasWholeClass(session, activeClassId) || hasSubject(session, activeClassId, s.subject.id));
  const activeCs = subjectList.find((s) => s.id === csId) ?? subjectList.find((s) => s.subject.id === link.get('subject_id'))
    ?? subjectList.find((s) => hasSubject(session, activeClassId, s.subject.id)) ?? subjectList[0];

  const subjectId = `${subjects.loading ? '' : activeCs?.subject.id ?? ''}`;
  const ctx = useMemo<ResultContext | null>(
    () => (activeClassId && termId && subjectId ? { academic_year_id: yearId, term_id: termId, class_id: activeClassId, subject_id: subjectId } : null),
    [yearId, termId, activeClassId, subjectId],
  );
  const results = useAsync(useCallback((): Promise<PaginatedResponse<ResultRow> | null> => (ctx ? listResults({ ...ctx, page, page_size: PAGE_SIZE, search: q || undefined, entry: entry || undefined }) : Promise.resolve(null)), [ctx, page, q, entry]));
  const summary = useAsync(useCallback((): Promise<ResultsSummary | null> => (ctx ? getResultsSummary(ctx) : Promise.resolve(null)), [ctx]));

  const releasedAt = !summary.loading && !summary.error ? summary.data?.released_at : null;
  const teachesIt = hasSubject(session, activeClassId, activeCs?.subject.id ?? '');
  const canCorrect = term?.status === 'CLOSED' && !isTeacher && !noGrading; // one by one, with a reason (contract §9.18)
  const canEnter = term?.status === 'ACTIVE' && teachesIt && !(isTeacher && releasedAt) && !noGrading;

  const reset = (fn: () => void) => { fn(); setPage(1); };
  const clear = () => { setSearch(''); setEntry(''); setPage(1); };
  const saved = () => { setEditing(null); results.reload(); summary.reload(); };

  const { data, error, loading, reload } = results;
  const rows = data && !error ? data.data.map((r, i) => ({ r, n: (data.pagination.page - 1) * data.pagination.page_size + i + 1 })) : null;
  const busy = years.loading || classes.loading || subjects.loading || (loading && !data);
  const topError = years.error ?? classes.error ?? subjects.error;

  return (
    <PageContainer
      title="Academic Results"
      description="Record and review class assessment and terminal exam scores for each class and subject."
      actions={<>
        <ExportButton label="Export Results" path="/results" filters={{ ...ctx, search: q || undefined, entry: entry || undefined }} fileName={`results ${activeClass?.name ?? ''} ${activeCs?.subject.name ?? ''} ${term?.name ?? ''}`} disabled={!ctx} />
        {releasedAt ? <Badge tone="teal" dot>Published to students on {formatDate(releasedAt)}</Badge>
          : !isTeacher && activeClass && term && term.status !== 'PLANNED' && subjectList.length > 0 && !subjects.loading && (
            <Button variant="surface" disabled={summary.loading} onClick={() => setReleasing(true)}><Icon name="publish" size={18} className="text-charcoal-muted" />Publish to Portal</Button>
          )}
      </>}
    >
      <ResultContextBar
        yearId={yearId} termId={termId} classId={activeClassId} subjectId={activeCs?.id ?? ''}
        yearOptions={isTeacher ? years.options.filter((o) => o.value === yearId) : years.options} termOptions={terms.map((t) => ({ value: t.id, label: t.name + TERM_NOTE[t.status] }))}
        classOptions={classList.map((c) => ({ value: c.id, label: `${c.name} (${c.student_count} students)` }))}
        subjectOptions={subjectList.map((s) => ({ value: s.id, label: `${s.subject.name}${s.teacher ? ` — ${s.teacher.display_name}` : ''}` }))}
        onYear={(v) => reset(() => { setYearId(v); setTermId(''); setClassId(''); setCsId(''); })} onTerm={(v) => reset(() => setTermId(v))}
        onClass={(v) => reset(() => { setClassId(v); setCsId(''); })} onSubject={(v) => reset(() => setCsId(v))}
      />

      {noGrading && <ReadOnlyNote>Results cannot be entered until the school’s grading settings are saved. {session.managesSchool ? <Link to="/app/settings#grading" className="font-semibold text-teal hover:text-teal-dark">Open grading settings</Link> : 'Ask an admin who manages the whole school.'}</ReadOnlyNote>}
      {term?.status === 'ACTIVE' && activeCs && !canEnter && !noGrading && <ReadOnlyNote>{teachesIt ? 'These results are published, so only a school admin can correct them.' : `You can read these results. The ${activeCs.subject.name} teacher enters them.`}</ReadOnlyNote>}
      {term && term.status !== 'ACTIVE' && <ReadOnlyNote>{term.status === 'CLOSED' ? isTeacher ? `${term.name} is closed, so only a school admin can correct its results.` : `${term.name} is closed. You can still correct a single result; the reason is kept with it.` : `${term.name} has not started, so results cannot be entered yet.`}</ReadOnlyNote>}
      {summary.data && !summary.error && <><ResultMetrics s={summary.data} /><GradeDistribution s={summary.data} /></>}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col justify-between gap-3 p-4 md:flex-row md:items-center">
          <Input filled icon="search" aria-label="Search learners" className="w-full md:max-w-md" placeholder="Search by name or admission number..." value={search} onChange={(e) => reset(() => setSearch(e.target.value))} />
          <Select filled aria-label="Entry status" className="w-full md:w-44" options={entryOptions} value={entry} onChange={(e) => reset(() => setEntry(e.target.value as ResultEntryFilter | ''))} />
        </div>
        {busy && !topError && <TableSkeleton label="Loading results…" />}
        {topError && <ErrorState title="Unable to load this page" message={`${topError.message} Please try again.`} onRetry={years.error ? years.reload : classes.error ? classes.reload : subjects.reload} />}
        {!busy && !topError && !activeClass && <EmptyState icon="meeting_room" title="No classes found" message={isTeacher ? 'You have no classes in this academic year.' : 'There are no active classes in this academic year.'} />}
        {!busy && !topError && activeClass && !term && <EmptyState icon="calendar_month" title="No terms set up" message={`This academic year has no ${activeClass.division} terms yet.`} />}
        {!busy && !topError && activeClass && term && !activeCs && <EmptyState icon="menu_book" title="No subjects for this class" message={isTeacher ? 'Your school admin adds the subjects of a class.' : 'Assign subjects and teachers to the class before entering results.'} />}
        {error && <ErrorState title="Unable to load results" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows && rows.length === 0 && <EmptyState title="No learners found" message="Try changing your search or filter." action={<Button variant="primary" onClick={clear}>Clear Filters</Button>} />}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <ResultsTable rows={rows} onEdit={canEnter || canCorrect ? setEditing : undefined} correcting={canCorrect} onCorrections={setReading} />
            <div className="border-t border-warm-200"><Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="learners" /></div>
          </div>
        )}
      </Card>
      {releasing && activeClass && term && (
        <ReleaseResultsModal yearId={yearId} term={term} cls={activeClass} subjects={subjectList} onClose={() => setReleasing(false)} onReleased={() => { setReleasing(false); summary.reload(); }} />
      )}
      {reading && <CorrectionsModal row={reading} onClose={() => setReading(null)} />}
      {editing && <EnterResultModal row={editing} ctx={ctx} subjectName={activeCs?.subject.name ?? ''} correcting={canCorrect} onClose={() => setEditing(null)} onSaved={saved} />}
    </PageContainer>
  );
}
