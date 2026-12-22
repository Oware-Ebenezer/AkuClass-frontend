import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../../../components/ui/Avatar';
import { Button } from '../../../../components/ui/Button';
import { Card } from '../../../../components/ui/Card';
import { CardTitle } from '../../../../components/ui/DetailField';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { ErrorState } from '../../../../components/ui/ErrorState';
import { Icon } from '../../../../components/ui/Icon';
import { TableSkeleton } from '../../../../components/ui/Skeleton';
import { useSession } from '../../../../context/session';
import { setSubjectTeacher } from '../../../../services/classService';
import type { ClassDetail, ClassSubject } from '../../../../types/class';
import type { ApiError } from '../../../../services/apiClient';
import { TeacherPickerModal } from '../TeacherPickerModal';
import { AssignSubjectModal } from './AssignSubjectModal';

interface Props { cls: ClassDetail; onChanged: () => void; subjects: ClassSubject[] | null; error: ApiError | null; loading: boolean; onRetry: () => void; }

export function ClassSubjectsSection({ cls, onChanged, subjects, error, loading, onRetry }: Props) {
  const { year, isTeacher } = useSession();
  const [assigning, setAssigning] = useState(false);
  const [changing, setChanging] = useState<ClassSubject | null>(null);
  const canChange = !isTeacher && cls.status === 'ACTIVE' && year !== null;
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <CardTitle icon="menu_book">Subjects &amp; Assigned Teachers</CardTitle>
        {canChange && subjects && <Button variant="surface" onClick={() => setAssigning(true)}><Icon name="add_circle" size={18} className="text-charcoal-muted" />Assign Subject</Button>}
      </div>
      {loading && !subjects && <TableSkeleton label="Loading subjects…" rows={4} columns={3} avatar={false} />}
      {error && <ErrorState title="Unable to load subjects" message={`${error.message} Please try again.`} onRetry={onRetry} />}
      {subjects && !error && subjects.length === 0 && <EmptyState icon="menu_book" title="No subjects assigned" message="Subjects will appear here once they are assigned to this class." />}
      {subjects && !error && subjects.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((s) => (
            <div key={s.id} className="flex flex-col justify-between gap-4 rounded-xl bg-warm-100 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold">{s.subject.name}</h3>
                {canChange && <button type="button" aria-label={`${s.teacher ? 'Change' : 'Choose'} the ${s.subject.name} teacher`} onClick={() => setChanging(s)}
                  className="shrink-0 rounded px-1 text-xs font-semibold text-teal hover:text-teal-dark focus-visible:outline-2 focus-visible:outline-teal">{s.teacher ? 'Change' : 'Choose teacher'}</button>}
              </div>
              {s.teacher ? (
                <div className="flex items-center gap-2">
                  <Avatar name={s.teacher.display_name} size={32} />
                  <div className="flex min-w-0 flex-col leading-tight">
                    {isTeacher ? <span className="truncate text-xs font-semibold">{s.teacher.display_name}</span>
                      : <Link to={`/app/teachers/${s.teacher.id}`} className="truncate text-xs font-semibold hover:text-teal">{s.teacher.display_name}</Link>}
                    <span className="text-[11px] text-charcoal-muted">{s.teacher.staff_number}</span>
                  </div>
                </div>
              ) : <span className="text-xs text-charcoal-muted">No teacher assigned</span>}
            </div>
          ))}
        </div>
      )}
      {assigning && year && <AssignSubjectModal cls={cls} yearId={year.id} taken={subjects ?? []} onClose={() => setAssigning(false)} onSaved={() => { setAssigning(false); onChanged(); }} />}
      {changing && (
        <TeacherPickerModal title={`${changing.subject.name} teacher in ${cls.name}`} hint="Work already set keeps the teacher who set it." none="No teacher" currentId={changing.teacher?.id ?? null}
          onSave={async (id) => { await setSubjectTeacher(changing.id, id); setChanging(null); onChanged(); }} onClose={() => setChanging(null)} />
      )}
    </Card>
  );
}
