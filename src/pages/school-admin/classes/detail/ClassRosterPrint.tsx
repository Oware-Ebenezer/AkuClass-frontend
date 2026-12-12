import { PrintDocument, PrintFacts, PrintSection, PrintTable } from '../../../../components/print/Print';
import { GENDER_LABEL, STATUS_LABEL } from '../../../../constants/student';
import type { ClassDetail } from '../../../../types/class';
import type { Student } from '../../../../types/student';

/** Every student enrolled in the class, not only the roster page on screen. */
export function ClassRosterPrint({ cls, students }: { cls: ClassDetail; students: Student[] }) {
  const female = students.filter((s) => s.gender === 'FEMALE').length;
  return (
    <PrintDocument title={`Class Roster · ${cls.name}`} subtitle={`${cls.academic_year} academic year`}>
      <PrintSection>
        <PrintFacts items={[
          ['Class', cls.name],
          ['Level', cls.level],
          ['Class teacher', cls.class_teacher?.full_name ?? 'Not assigned'],
          ['Students', `${students.length} (${female} female, ${students.length - female} male)`],
        ]} />
      </PrintSection>
      <PrintSection>
        <PrintTable
          headers={['No.', 'Student ID', 'Name', 'Gender', 'Status']}
          rows={[...students]
            .sort((a, b) => a.full_name.localeCompare(b.full_name))
            .map((s, n) => [n + 1, s.student_number, s.full_name, GENDER_LABEL[s.gender], STATUS_LABEL[s.status]])}
          empty="No students are enrolled in this class."
        />
      </PrintSection>
    </PrintDocument>
  );
}
