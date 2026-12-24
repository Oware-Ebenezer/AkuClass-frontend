import { useSession } from '../../../context/session';
import { Link } from 'react-router-dom';
import { Avatar } from '../../../components/ui/Avatar';
import { Table, type Column } from '../../../components/ui/Table';
import { ATTENDANCE_TARGET_PERCENT, GENDER_LABEL } from '../../../constants/student';
import type { Student } from '../../../types/student';
import { DivisionBadge } from '../../../components/ui/DivisionBadge';
import { AccountStatusBadge } from '../../../components/ui/AccountStatusBadge';
import { StudentActions } from './StudentActions';

const columnsFor = (onChanged: () => void): Column<Student>[] => [
  {
    key: 'student', header: 'Student',
    render: (s) => (
      <div className="flex items-center gap-2">
        <Avatar name={s.display_name} src={s.photo_url} size={36} className={s.status === 'INACTIVE' ? 'opacity-70 grayscale' : ''} />
        <div className="flex min-w-0 flex-col">
          <Link to={`/app/students/${s.id}`} className="font-semibold hover:text-teal">{s.display_name}</Link>
          <span className="max-w-[220px] truncate text-xs text-charcoal-muted">{s.email}</span>
        </div>
      </div>
    ),
  },
  { key: 'id', header: 'Admission No.', className: 'whitespace-nowrap', render: (s) => <span className="text-xs font-semibold text-charcoal-lighter">{s.admission_number}</span> },
  { key: 'division', header: 'Division', render: (s) => <DivisionBadge division={s.division} /> },
  { key: 'class', header: 'Class', className: 'whitespace-nowrap', render: (s) => s.class_name ?? <span className="text-charcoal-muted">No class yet</span> },
  { key: 'gender', header: 'Gender', render: (s) => <span className="text-charcoal-lighter">{GENDER_LABEL[s.gender]}</span> },
  {
    key: 'attendance', header: 'Attendance', className: 'whitespace-nowrap',
    render: (s) => (s.attendance_rate === null ? <span className="text-charcoal-muted">—</span> : (
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-warm-100">
          <div className={`h-full rounded-full ${s.attendance_rate < ATTENDANCE_TARGET_PERCENT ? 'bg-orange' : 'bg-teal'}`} style={{ width: `${s.attendance_rate}%` }} />
        </div>
        <span className="text-[11px] font-bold">{s.attendance_rate.toFixed(1)}%</span>
      </div>
    )),
  },
  { key: 'status', header: 'Status', className: 'whitespace-nowrap', render: (s) => <AccountStatusBadge status={s.status} /> },
  {
    key: 'actions', header: 'Actions', className: 'text-right whitespace-nowrap',
    render: (s) => (
      <div className="inline-flex items-center gap-1">
        <Link to={`/app/students/${s.id}`} className="rounded-md bg-teal-pale px-3 py-1 text-[11px] font-bold text-teal-dark transition-colors hover:bg-teal hover:text-white">View</Link>
        <StudentActions student={s} onChanged={onChanged} />
      </div>
    ),
  },
];

export function StudentsTable({ rows, onChanged }: { rows: Student[]; onChanged: () => void }) {
  const { divisions } = useSession();
  // With one division every row would show the same one.
  const columns = columnsFor(onChanged).filter((c) => divisions.length > 1 || c.key !== 'division');
  return <Table columns={columns} rows={rows} getRowKey={(s) => s.id} />;
}
