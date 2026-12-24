import { PrintDocument, PrintFacts, PrintSection, PrintTable } from '../../../../components/print/Print';
import { GENDER_LABEL, DIVISION_LABEL, STATUS_LABEL } from '../../../../constants/student';
import { OUTCOME_LABEL } from '../../../../constants/calendar';
import type { AcademicRecord, StudentDetail } from '../../../../types/student';
import { formatDate, monthRange } from '../../../../utils/format';

const score = (v: number | null, max: number) => (v === null ? '—' : `${v} / ${max}`);

/** The student's academic record for every year this admin may read, newest first. Contact and guardian details are left out on purpose. */
export function AcademicRecordPrint({ student: s, records }: { student: StudentDetail; records: AcademicRecord[] }) {
  return (
    <PrintDocument title="Academic Record" subtitle={`${s.display_name} · ${s.admission_number}`}>
      <PrintSection title="Student">
        <PrintFacts items={[
          ['Name', s.display_name],
          ['Admission Number', s.admission_number],
          ['Class', s.class_name ?? 'None this year'],
          ['Division', DIVISION_LABEL[s.division]],
          ['Gender', GENDER_LABEL[s.gender]],
          ['Date of birth', formatDate(s.date_of_birth, { day: 'numeric', month: 'long', year: 'numeric' })],
          ['Admitted', formatDate(s.admission_date, { day: 'numeric', month: 'long', year: 'numeric' })],
          ['Status', STATUS_LABEL[s.status]],
        ]} />
      </PrintSection>
      <PrintSection title="Enrollment history">
        <PrintTable
          headers={['Academic year', 'Class', 'Division', 'Class teacher', 'Period', 'Outcome']}
          rows={s.enrollment_history.map((e) => [e.academic_year, e.class_name, e.division, e.class_teacher ?? '—', monthRange(e.start_date, e.end_date), e.outcome ? OUTCOME_LABEL[e.outcome] : '—'])}
          empty="No enrollment history."
        />
      </PrintSection>
      {records.map((r) => r.terms.map((t) => (
        <PrintSection key={t.term.id} title={`${r.academic_year.name} · ${t.term.name} · ${r.class.name}`}>
          <PrintTable
            headers={['Subject', 'Class score', 'Exam score', 'Total', 'Grade', 'Remark']}
            rows={t.results.map((x) => [x.subject.name, score(x.class_score, x.class_score_max), score(x.exam_score, x.exam_score_max), x.total ?? '—', x.grade ?? '—', x.remark ?? '—'])}
            empty="No results recorded."
          />
          <p className="mt-1">{t.attendance
            ? `Attendance ${t.attendance.rate}%: present ${t.attendance.present}, absent ${t.attendance.absent}, late ${t.attendance.late}, excused ${t.attendance.excused}, of ${t.attendance.sessions} sessions.`
            : 'No attendance recorded.'}</p>
        </PrintSection>
      )))}
    </PrintDocument>
  );
}
