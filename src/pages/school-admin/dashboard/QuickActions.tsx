import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';

// `to` is set once the destination works; Add Teacher and Create Class wait for their create forms.
const secondary: { icon: string; label: string; to?: string }[] = [
  { icon: 'badge', label: '+ Add Teacher' },
  { icon: 'meeting_room', label: '+ Create Class' },
  { icon: 'fact_check', label: 'Record Attendance', to: '/app/attendance' },
  { icon: 'campaign', label: 'Publish Announcement', to: '/app/announcements?new=1' },
];

export function QuickActions() {
  const navigate = useNavigate();
  return (
    <Card className="flex flex-wrap items-center justify-between gap-2 p-4">
      <div className="flex items-center gap-1 text-xs font-bold text-charcoal-muted">
        <Icon name="bolt" className="text-teal" />Quick Actions
      </div>
      <div className="flex flex-1 flex-wrap items-center justify-start gap-2 md:justify-end">
        <Button variant="primary" onClick={() => navigate('/app/students?new=1')}><Icon name="person_add" />+ Add Student</Button>
        {secondary.map((a) => (
          <Button key={a.label} onClick={() => { if (a.to) navigate(a.to); }}><Icon name={a.icon} size={18} className="text-teal" />{a.label}</Button>
        ))}
      </div>
    </Card>
  );
}
