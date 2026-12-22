import { useState } from 'react';
import { AccountStatusBadge } from '../../../../components/ui/AccountStatusBadge';
import { useSession } from '../../../../context/session';
import { ReadOnlyNote } from '../../../../components/ui/ReadOnlyNote';
import { Avatar } from '../../../../components/ui/Avatar';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { Icon } from '../../../../components/ui/Icon';
import type { TeacherDetail } from '../../../../types/teacher';
import { LevelBadge } from '../../../../components/ui/LevelBadge';
import { PrintButton } from '../../../../components/print/Print';
import { TeacherActions } from '../TeacherActions';
import { TeacherFormModal } from '../TeacherFormModal';
import { TeacherSchedulePrint } from './TeacherSchedulePrint';
import { loadTeacherSchedule } from './teacherSchedule';

export function TeacherHero({ teacher: t, onChanged }: { teacher: TeacherDetail; onChanged: () => void }) {
  const { combinedSchool, managesSchool, divisions } = useSession();
  const [editing, setEditing] = useState(false);
  // One division's head may not change a teacher who also teaches in the other (contract §7.5).
  const locked = !managesSchool && t.level === 'BOTH';
  const classTeacherOf = t.classes.filter((c) => c.is_class_teacher).map((c) => c.name).join(', ');
  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <Avatar name={t.display_name} src={t.photo_url} size={112} shape="rounded" />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[28px] leading-9 font-bold tracking-tight">{t.display_name}</h1>
              <AccountStatusBadge status={t.status} />
              {combinedSchool && t.level && <LevelBadge level={t.level} />}
            </div>
            {classTeacherOf && <p className="flex items-center gap-1 text-sm font-semibold text-orange-dark"><Icon name="supervisor_account" size={18} />Class Teacher • {classTeacherOf}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-charcoal-muted">
              <span className="font-semibold whitespace-nowrap text-charcoal">{t.staff_number}</span>
              <span className="flex items-center gap-1"><Icon name="call" size={16} />{t.phone}</span>
              <span className="flex items-center gap-1"><Icon name="mail" size={16} />{t.email}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton label="Print Schedule"
            load={() => loadTeacherSchedule(t)}
            render={(schedule) => <TeacherSchedulePrint teacher={t} schedule={schedule} />} />
          {!locked && <>
            <Button variant="primary" onClick={() => setEditing(true)}><Icon name="edit" size={18} />Edit Teacher</Button>
            <TeacherActions teacher={t} trigger="icon" onChanged={onChanged} />
          </>}
        </div>
      </div>
      {locked && <ReadOnlyNote>This teacher also teaches in {divisions[0] === 'JHS' ? 'SHS' : 'JHS'}, so only an admin who manages both divisions can change them. Only {divisions[0]} classes are shown.</ReadOnlyNote>}
      {editing && <TeacherFormModal teacher={t} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />}
    </Card>
  );
}
