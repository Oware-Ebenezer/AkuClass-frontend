import { useState } from 'react';
import { hasWholeClass, useSession } from '../../../../context/session';
import { ReadOnlyNote } from '../../../../components/ui/ReadOnlyNote';
import { Avatar } from '../../../../components/ui/Avatar';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { Icon } from '../../../../components/ui/Icon';
import { getAcademicRecord } from '../../../../services/studentService';
import type { EnrollmentRecord, StudentDetail } from '../../../../types/student';
import { DivisionBadge } from '../../../../components/ui/DivisionBadge';
import { AccountStatusBadge } from '../../../../components/ui/AccountStatusBadge';
import { PrintButton } from '../../../../components/print/Print';
import { EditStudentDrawer } from '../EditStudentDrawer';
import { StudentActions } from '../StudentActions';
import { AcademicRecordPrint } from './AcademicRecordPrint';

export function ProfileHeader({ student, years, movedOn, onChanged }: { onChanged: () => void; student: StudentDetail; years: EnrollmentRecord[]; movedOn: boolean }) {
  const session = useSession();
  const { divisions, isTeacher } = session;
  const whole = hasWholeClass(session, student.class_id);
  const [editing, setEditing] = useState(false);
  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <Avatar name={student.display_name} src={student.photo_url} size={96} shape="rounded" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[28px] leading-9 font-bold tracking-tight">{student.display_name}</h1>
              {whole && <AccountStatusBadge status={student.status} />}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-charcoal-muted">
              <span>Admission No.: <span className="font-semibold whitespace-nowrap text-charcoal">{student.admission_number}</span></span>
              <span aria-hidden>•</span>
              <span className="flex items-center gap-1.5">
                <span className="rounded bg-warm-100 px-2 py-0.5 text-[11px] font-bold text-charcoal">{student.class_name ?? 'No class yet'}</span>
                {(movedOn || divisions.length > 1) && <DivisionBadge division={student.division} />}
              </span>
              {!movedOn && <><span aria-hidden>•</span>
              <span>Academic Year: <span className="font-medium text-charcoal">{student.academic_year}</span></span></>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!movedOn && !isTeacher && <>
            <Button variant="primary" onClick={() => setEditing(true)}><Icon name="edit" size={18} />Edit Student</Button>
            <StudentActions student={student} trigger="button" onChanged={onChanged} />
          </>}
          {whole && <PrintButton iconOnly label="Print academic record" load={() => Promise.all(years.map((y) => getAcademicRecord(student.id, y.academic_year_id)))} render={(records) => <AcademicRecordPrint student={student} records={records} />} />}
        </div>
      </div>
      {movedOn && <ReadOnlyNote>This student has moved to {student.division}. You can read the profile and the {divisions[0]} years, but not change them. {student.division} results and attendance are not shown.</ReadOnlyNote>}
      {editing && <EditStudentDrawer studentId={student.id} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />}
    </Card>
  );
}
