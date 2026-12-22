import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../../components/ui/Badge';
import { ExportButton } from '../../../../components/ExportButton';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { Icon } from '../../../../components/ui/Icon';
import { hasWholeClass, useSession } from '../../../../context/session';
import type { ClassDetail } from '../../../../types/class';
import { ClassActions } from '../ClassActions';
import { ClassFormModal } from '../ClassFormModal';
import { ClassStatusBadge } from '../ClassStatusBadge';
import { PrintButton } from '../../../../components/print/Print';
import { listClassStudents } from '../../../../services/classService';
import { fetchAllPages } from '../../../../utils/query';
import { ClassRosterPrint } from './ClassRosterPrint';

export function ClassHero({ cls, onChanged }: { cls: ClassDetail; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const session = useSession();
  const { isTeacher } = session;
  const termName = session.terms.find((t) => t.division === cls.division)?.name;
  return (
    <Card className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[28px] leading-9 font-bold tracking-tight">{cls.name}</h1>
          <ClassStatusBadge status={cls.status} />
          <Badge>{cls.level}</Badge>
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-charcoal-muted">
          <span className="inline-flex items-center gap-1">
            <Icon name="person" size={18} className="text-teal" />Class Teacher:{' '}
            {!cls.class_teacher ? <span>Not assigned</span> : isTeacher ? <span className="font-semibold">{cls.class_teacher.display_name}</span> : <Link to={`/app/teachers/${cls.class_teacher.id}`} className="font-semibold text-teal hover:underline">{cls.class_teacher.display_name}</Link>}
          </span>
          <span aria-hidden>•</span>
          <span className="inline-flex items-center gap-1"><Icon name="calendar_today" size={18} className="text-teal" />{cls.academic_year} Academic Year{termName && ` (${termName})`}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PrintButton label="Print Roster"
          load={() => fetchAllPages((page, size) => listClassStudents(cls.id, { page, page_size: size }))}
          render={(students) => <ClassRosterPrint cls={cls} students={students} withStatus={hasWholeClass(session, cls.id)} />} />
        {!isTeacher && <><ExportButton label="Export Roster" path="/students" filters={{ class_id: cls.id }} fileName={`students ${cls.name}`} />
        <Button variant="primary" onClick={() => setEditing(true)}><Icon name="edit" size={18} />Edit Class</Button>
        <ClassActions cls={cls} trigger="icon" onChanged={onChanged} /></>}
      </div>
      {editing && <ClassFormModal cls={cls} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />}
    </Card>
  );
}
