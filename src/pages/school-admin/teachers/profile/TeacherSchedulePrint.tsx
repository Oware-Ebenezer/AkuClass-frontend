import { PrintDocument, PrintFacts, PrintSection, PrintTable } from '../../../../components/print/Print';
import type { TeacherDetail } from '../../../../types/teacher';
import { TimetableGridPrint } from '../../timetable/TimetableGridPrint';
import type { TeacherSchedule } from './teacherSchedule';

export function TeacherSchedulePrint({ teacher: t, schedule }: { teacher: TeacherDetail; schedule: TeacherSchedule }) {
  const classTeacherOf = t.classes.filter((c) => c.is_class_teacher).map((c) => c.name).join(', ');
  return (
    <PrintDocument landscape title={`Teaching Schedule · ${t.display_name}`} subtitle={`${t.staff_number} · ${schedule.lessons.length} lessons a week`}>
      <PrintSection>
        <PrintFacts items={[
          ['Teacher', t.display_name],
          ['Staff Number', t.staff_number],
          ['Class teacher of', classTeacherOf || 'None'],
          ['Subjects', t.subjects.join(', ') || 'None'],
        ]} />
      </PrintSection>
      <PrintSection title="Weekly timetable">
        {schedule.lessons.length === 0 ? (
          <p className="italic">No timetable lessons are assigned to this teacher yet.</p>
        ) : (
          <TimetableGridPrint
            periods={schedule.periods}
            cell={(day, period) => schedule.lessons
              .filter((l) => l.day_of_week === day && l.period_id === period.id)
              .map((l) => (
                <div key={l.id}>
                  <div className="font-semibold">{l.subject.name}</div>
                  <div>{l.class_name}{l.room ? ` · ${l.room}` : ''}</div>
                </div>
              ))}
          />
        )}
      </PrintSection>
      <PrintSection title="Teaching assignments">
        <PrintTable
          headers={['Subject', 'Class', 'Role']}
          rows={t.assignments.map((a) => [a.subject.name, a.class.name, a.is_class_teacher ? 'Class teacher' : 'Subject teacher'])}
          empty="No teaching assignments."
        />
      </PrintSection>
    </PrintDocument>
  );
}
