import type { AcademicRecord, RecordAttendance, Student } from '../../types/student';
import { ApiError } from '../apiClient';
import { closedInSample, startedInSample, yearById } from './calendarStore';
import { classesFixture, attendanceNow, readableStudent } from './students';
import { resultFor } from './results';
import { hasSubject, hasWholeClass, teacherNow } from './scope';
import { subjectsOfClass } from './teachers';

// Dev-only stand-in for GET /students/{id}/academic-record (contract §10.2.2).
const notFound = () => new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'No record was found for this academic year.');

function attendanceFor(s: Student, termId: string): RecordAttendance | null {
  if (!startedInSample(termId)) return null;
  const seed = [...(s.id + termId)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const { sessions, present } = (!closedInSample(termId) ? attendanceNow(s) : { sessions: 68, present: 55 + (seed % 14) }) ?? { sessions: 0, present: 0 };
  if (!sessions) return null;
  const rest = sessions - present;
  const absent = Math.ceil(rest / 2);
  const late = Math.floor(rest / 3);
  return { sessions, present, absent, late, excused: rest - absent - late, rate: Math.round((present / sessions) * 1000) / 10 };
}

export async function academicRecord(studentId: string, yearId: string): Promise<AcademicRecord> {
  await new Promise((r) => setTimeout(r, 200));
  const { s, readable } = readableStudent(studentId);
  const enrolled = readable.find((y) => y.academic_year_id === yearId);
  const year = yearById(yearId);
  const cls = classesFixture.find((c) => c.id === enrolled?.class_id);
  if (!enrolled || !year || !cls) throw notFound();
  // A subject teacher reads only their own subjects, and no attendance (contract §7.6).
  const whole = !teacherNow() || hasWholeClass(s.class_id!);
  // A subject taught by two teachers in the sample data appears once.
  const subjects = new Map(subjectsOfClass(cls.id, yearId).filter((x) => whole || hasSubject(s.class_id!, x.subject.id)).map((x) => [x.subject.id, x.subject]));
  return {
    academic_year: { id: year.id, name: year.name },
    class: cls,
    terms: year.terms.filter((t) => t.division === cls.division && t.status !== 'PLANNED').map((t) => ({
      term: { id: t.id, name: t.name, status: t.status },
      results: [...subjects.values()].flatMap((subject) => {
        const r = resultFor({ academic_year_id: year.id, term_id: t.id, class_id: cls.id, subject_id: subject.id }, s);
        return r.result_id === null ? [] : [{
          result_id: r.result_id, subject, class_score: r.class_score, class_score_max: r.class_score_max, exam_score: r.exam_score,
          exam_score_max: r.exam_score_max, total: r.total, grade: r.grade, grade_label: r.grade_label, remark: r.remark,
        }];
      }),
      attendance: whole ? attendanceFor(s, t.id) : null,
    })),
  };
}
