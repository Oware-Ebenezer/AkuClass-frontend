import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { Select } from '../../../components/ui/Select';
import { StatTile } from '../../../components/ui/StatTile';
import { AUDIENCE_LABEL, readableAudiences } from '../../../constants/announcement';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getAnnouncementCounts, listAnnouncements, listMyAnnouncements } from '../../../services/announcementService';
import { listClasses } from '../../../services/classService';
import type { AnnouncementListParams, AnnouncementStatus, AudienceType } from '../../../types/announcement';
import { AnnouncementFormModal, type FormEditor } from './AnnouncementFormModal';
import { AnnouncementPreview } from './AnnouncementPreview';
import { AnnouncementsTable } from './AnnouncementsTable';

const PAGE_SIZE = 10;

export default function AnnouncementsPage() {
  const session = useSession();
  const { year, isTeacher } = session;
  const canWrite = !isTeacher || session.myClasses.length > 0;
  const audienceOptions = [{ value: '', label: 'All Audiences' }, ...readableAudiences(session).map((v) => ({ value: v, label: AUDIENCE_LABEL[v] }))];
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AnnouncementStatus | ''>('');
  const [audience, setAudience] = useState<AudienceType | ''>('');
  const [page, setPage] = useState(1);
  // Other screens link here with ?announcement=<id> (open that notice) or ?new=1 (open the form).
  const [query, setQuery] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(() => query.get('announcement'));
  // A teacher reads what is addressed to them, and keeps what they wrote apart (contract §10.10).
  const [view, setView] = useState<'received' | 'written'>(() => (isTeacher && query.get('new') !== '1' ? 'received' : 'written'));
  const received = view === 'received';
  const [version, setVersion] = useState(0);
  const [editor, setEditor] = useState<FormEditor | null>(() => (query.get('new') === '1' && canWrite ? {} : null));
  useEffect(() => {
    if (query.has('announcement') || query.has('new')) setQuery({}, { replace: true });
  }, [query, setQuery]);
  const q = useDebouncedValue(search.trim(), 300);

  const params = useMemo<AnnouncementListParams>(() => ({ page, page_size: PAGE_SIZE, search: q || undefined, status: status || undefined, audience_type: audience || undefined }), [page, q, status, audience]);
  const list = useAsync(useCallback(() => (received ? listMyAnnouncements(params) : listAnnouncements(params)), [params, received]));
  const counts = useAsync(getAnnouncementCounts);
  const classes = useAsync(useCallback(() => listClasses({ page: 1, page_size: 100, academic_year_id: year?.id, status: 'ACTIVE' }), [year?.id]));

  const classNames = useMemo(() => new Map((classes.data?.data ?? []).map((k) => [k.id, k.name])), [classes.data]);

  const reset = (fn: () => void) => { fn(); setPage(1); };
  const clear = () => { setSearch(''); setStatus(''); setAudience(''); setPage(1); };
  const changed = () => { list.reload(); counts.reload(); setVersion((v) => v + 1); };
  const saved = () => { setEditor(null); if (received) show('written'); changed(); };

  const { data, error, loading, reload } = list;
  const rows = data && !error ? data.data : null;
  const activeId = selectedId ?? rows?.[0]?.id ?? null;
  const c = received ? null : counts.data;
  const show = (v: typeof view) => { setView(v); setSelectedId(null); clear(); };
  const tab = (active: boolean) => `rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${active ? 'bg-teal text-white shadow-sm' : 'text-charcoal-lighter hover:text-charcoal'}`;
  const tabs: { value: AnnouncementStatus | ''; label: string; n?: number }[] = [
    { value: '', label: 'All', n: c?.total }, { value: 'PUBLISHED', label: 'Published', n: c?.published }, { value: 'DRAFT', label: 'Drafts', n: c?.draft }, { value: 'ARCHIVED', label: 'Archived', n: c?.archived },
  ];

  return (
    <PageContainer
      title="Announcements"
      description={isTeacher ? 'Read notices for you, and write to the classes you teach.' : session.managesSchool ? `Write, publish and archive notices for the whole school, ${session.combinedSchool ? 'a division, ' : ''}a class or staff.` : `Write, publish and archive notices for ${session.divisions[0]} or one of its classes.`}
      actions={<>
        {!isTeacher && <ExportButton label="Export Log" path="/announcements" filters={params} fileName="announcements" />}
        {canWrite && <Button variant="primary" onClick={() => setEditor({})}><Icon name="add" />Create Announcement</Button>}
      </>}
    >
      {isTeacher && (
        <div className="inline-flex self-start rounded-lg bg-surface p-1 shadow-sm" role="group" aria-label="Show">
          <button type="button" aria-pressed={received} className={tab(received)} onClick={() => show('received')}>For me</button>
          <button type="button" aria-pressed={!received} className={tab(!received)} onClick={() => show('written')}>Written by me</button>
        </div>
      )}
      {c && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Total Announcements" icon="campaign" value={c.total} />
          <StatTile label="Published" icon="publish" value={c.published} aside="Visible now" />
          <StatTile label="Drafts" icon="edit_note" value={c.draft} aside="Not yet visible" />
          <StatTile label="Archived" icon="archive" value={c.archived} />
        </div>
      )}

      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <Input filled icon="search" aria-label="Search announcements" className="w-full lg:max-w-md" placeholder="Search by title or author..." value={search} onChange={(e) => reset(() => setSearch(e.target.value))} />
        {!received && <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-warm-100 p-1" role="group" aria-label="Status">
            {tabs.map((t) => <button key={t.label} type="button" aria-pressed={status === t.value} className={tab(status === t.value)} onClick={() => reset(() => setStatus(t.value))}>{t.label}{t.n !== undefined ? ` (${t.n})` : ''}</button>)}
          </div>
          {!isTeacher && <Select filled aria-label="Audience" className="w-44" options={audienceOptions} value={audience} onChange={(e) => reset(() => setAudience(e.target.value as AudienceType | ''))} />}
        </div>}
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <Card className="overflow-hidden p-0 xl:col-span-7">
          {loading && !data && <TableSkeleton label="Loading announcements…" columns={4} avatar={false} />}
          {error && <ErrorState title="Unable to load announcements" message={`${error.message} Please try again.`} onRetry={reload} />}
          {rows && rows.length === 0 && (!isTeacher || search || status
            ? <EmptyState title="No announcements found" message="Try changing your search or filters." action={<Button variant="primary" onClick={clear}>Clear Filters</Button>} />
            : <EmptyState icon="campaign" title="No announcements yet" message={received ? 'Notices for you and your classes appear here.' : 'What you write to your classes appears here.'} />)}
          {rows && rows.length > 0 && data && (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <AnnouncementsTable classNames={classNames} rows={rows} selectedId={activeId} onSelect={setSelectedId} />
              <div className="border-t border-warm-200"><Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="announcements" /></div>
            </div>
          )}
        </Card>
        <div className="xl:col-span-5"><AnnouncementPreview classNames={classNames} id={activeId} version={version} onChanged={changed} onEdit={(a) => setEditor({ announcement: a })} /></div>
      </div>
      {editor && <AnnouncementFormModal editor={editor} classes={classes.data?.data ?? []} onClose={() => setEditor(null)} onSaved={saved} />}
    </PageContainer>
  );
}
