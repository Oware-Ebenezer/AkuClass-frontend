import { useSession } from '../../../context/session';
import { Link } from 'react-router-dom';
import { AccountStatusBadge } from '../../../components/ui/AccountStatusBadge';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { LevelBadge } from '../../../components/ui/LevelBadge';
import { Table, type Column } from '../../../components/ui/Table';
import type { Teacher } from '../../../types/teacher';
import { TeacherActions } from './TeacherActions';

const MAX_CLASSES = 3;
const none = <span className="text-charcoal-muted">—</span>;

const columnsFor = (onChanged: () => void): Column<Teacher>[] => [
  {
    key: 'teacher', header: 'Teacher',
    render: (t) => (
      <div className="flex items-center gap-3">
        <Avatar name={t.display_name} src={t.photo_url} size={40} />
        <div className="flex min-w-0 flex-col">
          <Link to={`/app/teachers/${t.id}`} className="font-semibold whitespace-nowrap hover:text-teal">{t.display_name}</Link>
          <span className="max-w-[220px] truncate text-xs text-charcoal-muted">{t.email}</span>
        </div>
      </div>
    ),
  },
  { key: 'id', header: 'Staff No.', className: 'whitespace-nowrap', render: (t) => <span className="text-xs font-semibold text-charcoal-lighter">{t.staff_number}</span> },
  { key: 'phone', header: 'Phone', className: 'whitespace-nowrap', render: (t) => t.phone },
  { key: 'level', header: 'Level', className: 'whitespace-nowrap', render: (t) => (t.level ? <LevelBadge level={t.level} /> : none) },
  {
    key: 'subjects', header: 'Assigned Subjects',
    render: (t) => t.subjects.length === 0 ? none : (
      <div className="flex flex-wrap gap-1">{t.subjects.map((s) => <span key={s} className="rounded bg-warm-100 px-2 py-0.5 text-xs">{s}</span>)}</div>
    ),
  },
  {
    key: 'classes', header: 'Assigned Classes',
    render: (t) => t.classes.length === 0 ? none : (
      <div className="space-y-1">
        {t.classes.slice(0, MAX_CLASSES).map((c) => (
          <div key={c.id} className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium">{c.name}</span>
            {c.is_class_teacher && <Badge tone="orange">Class Teacher</Badge>}
          </div>
        ))}
        {t.classes.length > MAX_CLASSES && <span className="text-xs text-charcoal-muted">+{t.classes.length - MAX_CLASSES} more</span>}
      </div>
    ),
  },
  { key: 'status', header: 'Status', className: 'whitespace-nowrap', render: (t) => <AccountStatusBadge status={t.status} /> },
  {
    key: 'actions', header: 'Actions', className: 'text-right whitespace-nowrap',
    render: (t) => (
      <div className="inline-flex items-center gap-1">
        <Link to={`/app/teachers/${t.id}`} className="rounded-md bg-teal-pale px-3 py-1 text-[11px] font-bold text-teal-dark transition-colors hover:bg-teal hover:text-white">View</Link>
        <TeacherActions teacher={t} onChanged={onChanged} />
      </div>
    ),
  },
];

export function TeachersTable({ rows, onChanged }: { rows: Teacher[]; onChanged: () => void }) {
  const { combinedSchool } = useSession();
  // In a school with one division every teacher has the same level.
  const columns = columnsFor(onChanged).filter((c) => combinedSchool || c.key !== 'level');
  return <Table columns={columns} rows={rows} getRowKey={(t) => t.id} />;
}
