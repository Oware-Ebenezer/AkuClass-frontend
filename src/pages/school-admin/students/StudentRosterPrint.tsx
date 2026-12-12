import { PrintDocument, PrintSection, PrintTable } from '../../../components/print/Print';
import { GENDER_LABEL, STATUS_LABEL } from '../../../constants/student';
import type { Student } from '../../../types/student';

/** One roster per class, each on its own page, for every student matching the current filters. */
export function StudentRosterPrint({ students, filterLabel }: { students: Student[]; filterLabel: string }) {
  const byClass = new Map<string, Student[]>();
  for (const s of students) byClass.set(s.class_name, [...(byClass.get(s.class_name) ?? []), s]);
  const classes = [...byClass.entries()].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));

  return (
    <PrintDocument title="Student Rosters" subtitle={`${filterLabel} · ${students.length} students in ${classes.length} ${classes.length === 1 ? 'class' : 'classes'}`}>
      {classes.length === 0 && <p className="italic">No students match the current filters.</p>}
      {classes.map(([className, rows], i) => (
        <PrintSection key={className} title={`${className} · ${rows.length} students`} newPage={i > 0}>
          <PrintTable
            headers={['No.', 'Student ID', 'Name', 'Gender', 'Status']}
            rows={[...rows]
              .sort((a, b) => a.full_name.localeCompare(b.full_name))
              .map((s, n) => [n + 1, s.student_number, s.full_name, GENDER_LABEL[s.gender], STATUS_LABEL[s.status]])}
          />
        </PrintSection>
      ))}
    </PrintDocument>
  );
}
