import { Link } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { CardTitle } from '../../components/ui/DetailField';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { DashboardSkeleton, TextSkeleton } from '../../components/ui/Skeleton';
import { StatTile } from '../../components/ui/StatTile';
import { ATTENTION } from '../../constants/platform';
import { useAsync } from '../../hooks/useAsync';
import { getPlatformDashboard, listAuditLogs } from '../../services/platformService';
import { AuditTable } from './AuditTable';

const LINK = 'shrink-0 text-xs font-semibold text-teal hover:text-teal-dark';
const latest = () => listAuditLogs({ page: 1, page_size: 5 });

function RecentActivity() {
  const { data, error, loading, reload } = useAsync(latest);
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between gap-2 pb-4"><CardTitle icon="history">Recent Activity</CardTitle><Link to="/platform/audit-log" className={LINK}>Full audit log</Link></div>
      {loading && !data && <TextSkeleton label="Loading activity…" />}
      {error && <ErrorState title="Unable to load recent activity" message={error.message} onRetry={reload} />}
      {data && !error && (data.data.length ? <AuditTable rows={data.data} brief /> : <p className="text-sm text-charcoal-muted">Nothing has happened yet.</p>)}
    </Card>
  );
}

export default function PlatformDashboardPage() {
  const { data: d, error, loading, reload } = useAsync(getPlatformDashboard);
  return (
    <PageContainer title="Dashboard" description="The schools on AkuClass, and what needs your attention."
      actions={<Link to="/platform/schools?new=1" className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-semibold text-on-orange shadow-sm hover:bg-orange-light"><Icon name="add" />Add School</Link>}>
      {loading && !d && <DashboardSkeleton />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {d && !error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Schools" icon="apartment" value={d.schools.active.toLocaleString()} aside={d.schools.suspended ? `active · ${d.schools.suspended} suspended` : 'active'} />
            <StatTile label="School Admins" icon="admin_panel_settings" value={d.school_admins.toLocaleString()} />
            <StatTile label="Teachers" icon="person_apron" value={d.teachers.toLocaleString()} />
            <StatTile label="Students" icon="school" value={d.students.toLocaleString()} />
          </div>
          <Card className="space-y-4">
            <CardTitle icon="priority_high">Needs Attention</CardTitle>
            {d.attention.length === 0 ? <EmptyState icon="check_circle" title="All set" message="Every active school has an admin and an academic year." /> : (
              <ul className="space-y-2">
                {d.attention.map(({ school, reasons }) => (
                  <li key={school.id} className="flex items-center justify-between gap-3 rounded-lg bg-warm-100 p-3">
                    <div className="min-w-0 text-sm"><b>{school.name}</b>{reasons.map((r) => <span key={r} className="block text-xs text-charcoal-muted">{ATTENTION[r]}</span>)}</div>
                    <Link to={`/platform/schools/${encodeURIComponent(school.id)}`} aria-label={`Open ${school.name}`} className={LINK}>Open</Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
      <RecentActivity />
    </PageContainer>
  );
}
