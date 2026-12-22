import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { ErrorState } from '../../../components/ui/ErrorState';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { DetailSkeleton } from '../../../components/ui/Skeleton';
import { hasWholeClass, useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { getAcademicRecord, getStudent } from '../../../services/studentService';
import type { AcademicRecord } from '../../../types/student';
import { AttendanceSummaryCard } from './profile/AttendanceSummaryCard';
import { ContactCard } from './profile/ContactCard';
import { EnrollmentHistoryCard } from './profile/EnrollmentHistoryCard';
import { ProfileHeader } from './profile/ProfileHeader';
import { ResultsCard } from './profile/ResultsCard';
import { StudentInformationCard } from './profile/StudentInformationCard';

export default function StudentProfilePage() {
  const { studentId = '' } = useParams();
  const { data, error, loading, reload } = useAsync(useCallback(() => getStudent(studentId), [studentId]));
  const session = useSession();
  const { divisions, isTeacher } = session;
  // The latest enrollment is in the other division: the backend allows reading only (contract §7.5).
  const movedOn = data ? !isTeacher && !divisions.includes(data.division) : false;
  // Contact details, attendance and every result are for the class teacher (contract §7.6).
  const whole = data ? hasWholeClass(session, data.class_id) : false;
  const classId = data?.class_id ?? '';
  // After a move the other division's years are still listed, but only its own can be opened.
  const years = (data?.enrollment_history ?? []).filter((e) => !movedOn || divisions.includes(e.division));
  const [chosenYear, setYearId] = useState('');
  const [chosenTerm, setTermId] = useState('');
  const yearId = years.find((y) => y.academic_year_id === chosenYear)?.academic_year_id ?? years[0]?.academic_year_id ?? '';
  const record = useAsync(useCallback((): Promise<AcademicRecord | null> => (yearId ? getAcademicRecord(studentId, yearId) : Promise.resolve(null)), [studentId, yearId]));
  // The latest term unless another is chosen. The previous year's record stays out of sight while the next one loads.
  const terms = record.data?.academic_year.id === yearId ? record.data.terms : [];
  const term = terms.find((t) => t.term.id === chosenTerm) ?? terms.at(-1) ?? null;
  const notFound = error?.kind === 'not_found';

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-charcoal-muted">
        <span>Academics</span>
        <Icon name="chevron_right" size={16} />
        {isTeacher ? data ? <Link to={`/app/classes/${encodeURIComponent(classId)}`} className="hover:text-teal">{data.class_name}</Link> : <Link to="/app/classes" className="hover:text-teal">My Classes</Link>
          : <Link to="/app/students" className="hover:text-teal">Students</Link>}
        <Icon name="chevron_right" size={16} />
        <span className="font-semibold text-charcoal">Student Profile</span>
      </nav>

      {loading && !data && <DetailSkeleton label="Loading student profile…" />}
      {error && (
        <>
          <ErrorState title={notFound ? 'Student not found' : 'Unable to load this student'}
            message={notFound ? error.message : `${error.message} Please try again.`} onRetry={notFound ? undefined : reload} />
          <Link to={isTeacher ? '/app/classes' : '/app/students'} className="mx-auto -mt-12 text-xs font-semibold text-teal hover:text-teal-dark">Back to {isTeacher ? 'My Classes' : 'Students'}</Link>
        </>
      )}
      {data && !error && (
        <>
          <ProfileHeader student={data} years={years} movedOn={movedOn} onChanged={reload} />
          {!whole && <ReadOnlyNote>Contact details, attendance and other subjects are shown only to the class teacher. Enter results on the <Link to={`/app/results?class_id=${encodeURIComponent(classId)}`} className="font-semibold text-teal hover:text-teal-dark">Results</Link> page.</ReadOnlyNote>}
          {!whole && <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7"><ResultsCard years={years} yearId={yearId} onYear={(id) => { setYearId(id); setTermId(''); }} record={record} term={term} onTerm={setTermId} /></div>
            <div className="lg:col-span-5"><EnrollmentHistoryCard history={data.enrollment_history} /></div>
          </div>}
          {whole && <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-7">
              <StudentInformationCard student={data} />
              <ContactCard student={data} />
              <ResultsCard years={years} yearId={yearId} onYear={(id) => { setYearId(id); setTermId(''); }} record={record} term={term} onTerm={setTermId} />
            </div>
            <div className="flex flex-col gap-6 lg:col-span-5">
              <AttendanceSummaryCard record={record} term={term} movedOn={movedOn} />
              <EnrollmentHistoryCard history={data.enrollment_history} />
            </div>
          </div>}
        </>
      )}
    </div>
  );
}
