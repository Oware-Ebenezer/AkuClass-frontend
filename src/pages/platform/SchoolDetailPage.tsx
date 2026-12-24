import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardTitle, Field } from '../../components/ui/DetailField';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { DetailSkeleton } from '../../components/ui/Skeleton';
import { StatTile } from '../../components/ui/StatTile';
import { ATTENTION, SCHOOL_TYPE_LABEL } from '../../constants/platform';
import { useAsync } from '../../hooks/useAsync';
import { getPlatformDashboard, getSchool } from '../../services/platformService';
import type { SchoolDetail } from '../../types/platform';
import { formatDate } from '../../utils/format';
import { SchoolAdminsCard } from './SchoolAdminsCard';
import { SchoolStatusBadge } from './SchoolBadges';
import { SchoolFormModal } from './SchoolFormModal';
import { SchoolStatusModal } from './SchoolStatusModal';

function SchoolView({ school: s, onChanged }: { school: SchoolDetail; onChanged: () => void }) {
  const [open, setOpen] = useState<'edit' | 'status' | null>(null);
  // The warnings are worked out by the backend, for the dashboard (contract §10.12).
  const platform = useAsync(getPlatformDashboard);
  const warnings = platform.data?.attention.find((a) => a.school.id === s.id)?.reasons ?? [];
  const changed = () => { platform.reload(); onChanged(); };
  const saved = () => { setOpen(null); changed(); };
  return (
    <PageContainer title={s.name} description={`${s.code} · ${SCHOOL_TYPE_LABEL[s.school_type]}`}
      eyebrow={<><Link to="/platform/schools" className="hover:text-teal">Schools</Link><Icon name="chevron_right" size={14} /><span className="text-charcoal">{s.name}</span></>}
      actions={<>
        <SchoolStatusBadge status={s.status} />
        <Button variant="surface" onClick={() => setOpen('status')}><Icon name={s.status === 'ACTIVE' ? 'block' : 'check_circle'} size={18} className="text-charcoal-muted" />{s.status === 'ACTIVE' ? 'Suspend' : 'Make Active'}</Button>
        <Button variant="primary" onClick={() => setOpen('edit')}><Icon name="edit" size={18} />Edit School</Button>
      </>}>
      {s.status === 'SUSPENDED' && <p className="flex items-start gap-2 rounded-xl bg-danger-pale p-4 text-sm"><Icon name="block" className="shrink-0 text-danger" />This school is suspended. Nobody in it can sign in, and all its records are kept.</p>}
      {warnings.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-orange-pale p-4 text-sm">
          {warnings.map((w) => <li key={w} className="flex items-start gap-2"><Icon name="warning" size={20} className="shrink-0 text-orange-dark" />{ATTENTION[w]}</li>)}
        </ul>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Active Students" icon="school" value={s.counts.students.toLocaleString()} />
        <StatTile label="Active Teachers" icon="person_apron" value={s.counts.teachers.toLocaleString()} />
        <StatTile label="Active Admins" icon="admin_panel_settings" value={s.counts.active_admins} />
      </div>
      <SchoolAdminsCard school={s} onChanged={changed} />
      <Card className="space-y-5">
        <div className="flex items-center justify-between gap-2"><CardTitle icon="apartment">School Details</CardTitle><Link to={`/platform/audit-log?school_id=${encodeURIComponent(s.id)}`} className="text-xs font-semibold text-teal hover:text-teal-dark">View activity</Link></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Address">{s.address ?? 'Not given'}</Field>
          <Field label="Phone">{s.phone ?? 'Not given'}</Field>
          <Field label="Email"><span className="break-all">{s.email ?? 'Not given'}</span></Field>
          <Field label="Academic Year">{s.active_academic_year?.name ?? 'None active'}</Field>
          <Field label="Added">{formatDate(s.created_at)}</Field>
        </div>
      </Card>
      {open === 'edit' && <SchoolFormModal school={s} onClose={() => setOpen(null)} onSaved={saved} />}
      {open === 'status' && <SchoolStatusModal school={s} onClose={() => setOpen(null)} onSaved={saved} />}
    </PageContainer>
  );
}

export default function SchoolDetailPage() {
  const { schoolId = '' } = useParams();
  const { data, error, loading, reload } = useAsync(useCallback(() => getSchool(schoolId), [schoolId]));
  if (data && !error) return <SchoolView key={data.id} school={data} onChanged={reload} />;
  return (
    <PageContainer title="School">
      {loading && <DetailSkeleton label="Loading school…" />}
      {error && <Card><ErrorState title={error.status === 404 ? 'School not found' : 'Unable to load this school'} message={error.message} onRetry={error.status === 404 ? undefined : reload} />
        <p className="pb-6 text-center"><Link to="/platform/schools" className="text-xs font-semibold text-teal hover:text-teal-dark">Back to Schools</Link></p></Card>}
    </PageContainer>
  );
}
