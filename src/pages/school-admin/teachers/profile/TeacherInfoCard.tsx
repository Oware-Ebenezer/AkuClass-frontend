import { useSession } from '../../../../context/session';
import { Card } from '../../../../components/ui/Card';
import { CardTitle, Field } from '../../../../components/ui/DetailField';
import { DIVISION_LABEL, STATUS_LABEL } from '../../../../constants/student';
import type { TeacherDetail, TeacherLevel } from '../../../../types/teacher';

const LEVEL_LABEL: Record<TeacherLevel, string> = { JHS: DIVISION_LABEL.JHS, SHS: DIVISION_LABEL.SHS, BOTH: 'JHS & SHS' };

export function TeacherInfoCard({ teacher: t }: { teacher: TeacherDetail }) {
  const { combinedSchool } = useSession();
  const classTeacherOf = t.classes.filter((c) => c.is_class_teacher).map((c) => c.name).join(', ');
  return (
    <Card className="space-y-4">
      <CardTitle icon="badge">Teacher Information</CardTitle>
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="Full Name"><b>{t.display_name}</b></Field>
        <Field label="Staff Number"><b className="whitespace-nowrap">{t.staff_number}</b></Field>
        {combinedSchool && <Field label="Level">{t.level ? LEVEL_LABEL[t.level] : 'No classes yet'}</Field>}
        <Field label="Status">{STATUS_LABEL[t.status]}</Field>
        <Field label="Subjects" className="sm:col-span-2">{t.subjects.length ? t.subjects.join(', ') : '—'}</Field>
        <Field label="Class Teacher Of" className="sm:col-span-2">{classTeacherOf || '—'}</Field>
      </div>
    </Card>
  );
}
