import { PrintDocument, PrintFacts, PrintSection, PrintTable } from '../../../../components/print/Print';
import { GENDER_LABEL, SECTION_LABEL, STATUS_LABEL } from '../../../../constants/student';
import type { StudentDetail } from '../../../../types/student';
import { formatDate } from '../../../../utils/format';

/** The student's academic record. Contact and guardian details are left out on purpose. */
export function AcademicRecordPrint({ student: s }: { student: StudentDetail }) {
  const a = s.attendance_summary;
  return (
    <PrintDocument title="Academic Record" subtitle={`${s.full_name} · ${s.student_number}`}>
      <PrintSection title="Student">
        <PrintFacts items={[
          ['Name', s.full_name],
          ['Student ID', s.student_number],
          ['Class', s.class_name],
          ['Section', SECTION_LABEL[s.school_section]],
          ['Gender', GENDER_LABEL[s.gender]],
          ['Date of birth', formatDate(s.date_of_birth, { day: 'numeric', month: 'long', year: 'numeric' })],
          ['Admitted', formatDate(s.admission_date, { day: 'numeric', month: 'long', year: 'numeric' })],
          ['Status', STATUS_LABEL[s.status]],
        ]} />
      </PrintSection>
      <PrintSection title="Results">
        <PrintTable
          headers={['Subject', 'Score', 'Grade', 'Remark', 'Term']}
          rows={s.recent_results.map((r) => [r.subject, `${r.score}%`, r.grade, r.remark, r.term])}
          empty="No results recorded yet."
        />
      </PrintSection>
      <PrintSection title="Attendance">
        <PrintFacts items={[
          ['Attendance rate', `${a.rate}% (target ${a.target_percent}%)`],
          ['Present', a.present],
          ['Absent', a.absent],
          ['Late', a.late],
          ['Excused', a.excused],
        ]} />
      </PrintSection>
      <PrintSection title="Enrollment history">
        <PrintTable
          headers={['Academic year', 'Class', 'Section', 'Class teacher', 'Period']}
          rows={s.enrollment_history.map((e) => [e.academic_year, e.class_name, e.school_section, e.class_teacher, e.period])}
          empty="No enrollment history."
        />
      </PrintSection>
    </PrintDocument>
  );
}
