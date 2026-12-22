import { Navigate, Route, Routes } from 'react-router-dom';
import SchoolAdminLayout from '../layouts/SchoolAdminLayout';
import AttendancePage from '../pages/school-admin/attendance/AttendancePage';
import ClassesPage from '../pages/school-admin/classes/ClassesPage';
import StudentsPage from '../pages/school-admin/students/StudentsPage';
import StudentProfilePage from '../pages/school-admin/students/StudentProfilePage';
import DashboardPage from '../pages/school-admin/DashboardPage';
import { PageContainer } from '../components/layout/PageContainer';
import TeachersPage from '../pages/school-admin/teachers/TeachersPage';
import ClassDetailPage from '../pages/school-admin/classes/ClassDetailPage';
import TeacherProfilePage from '../pages/school-admin/teachers/TeacherProfilePage';
import SubjectsPage from '../pages/school-admin/subjects/SubjectsPage';
import AssignmentsPage from '../pages/school-admin/assignments/AssignmentsPage';
import AssignmentDetailPage from '../pages/school-admin/assignments/AssignmentDetailPage';
import ResultsPage from '../pages/school-admin/results/ResultsPage';
import TimetablePage from '../pages/school-admin/timetable/TimetablePage';
import AcademicCalendarPage from '../pages/school-admin/calendar/AcademicCalendarPage';
import PrepareYearPage from '../pages/school-admin/calendar/PrepareYearPage';
import AnnouncementsPage from '../pages/school-admin/announcements/AnnouncementsPage';
import NotificationsPage from '../pages/school-admin/notifications/NotificationsPage';
import SettingsPage from '../pages/school-admin/settings/SettingsPage';
import SignInPage from '../pages/auth/SignInPage';
import ChoosePasswordPage from '../pages/auth/ChoosePasswordPage';
import ChangePasswordPage from '../pages/auth/ChangePasswordPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import MyClassesPage from '../pages/teacher/MyClassesPage';
import MyTimetablePage from '../pages/teacher/MyTimetablePage';
import TeacherDashboardPage from '../pages/teacher/TeacherDashboardPage';
import AuditLogPage from '../pages/platform/AuditLogPage';
import PlatformDashboardPage from '../pages/platform/PlatformDashboardPage';
import PlatformSettingsPage from '../pages/platform/PlatformSettingsPage';
import SchoolDetailPage from '../pages/platform/SchoolDetailPage';
import SchoolsPage from '../pages/platform/SchoolsPage';
import { ByRole, RequireStaff, RequireSuperAdmin } from './RequireStaff';

function NotBuiltYet() {
  return <PageContainer title="Not available yet" description="This screen has not been implemented." />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="login" element={<SignInPage />} />
      <Route path="choose-password" element={<ChoosePasswordPage />} />
      <Route path="change-password" element={<ChangePasswordPage />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
      <Route path="reset-password" element={<ResetPasswordPage />} />
      <Route path="app" element={<RequireStaff><SchoolAdminLayout /></RequireStaff>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<ByRole admin={<DashboardPage />} teacher={<TeacherDashboardPage />} />} />
        <Route path="students" element={<ByRole admin={<StudentsPage />} />} />
        <Route path="students/:studentId" element={<StudentProfilePage />} />
        <Route path="classes" element={<ByRole admin={<ClassesPage />} teacher={<MyClassesPage />} />} />
        <Route path="classes/:classId" element= {<ClassDetailPage/>} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="assignments/:assignmentId" element={<AssignmentDetailPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="results" element={<ResultsPage/>} />
        <Route path="timetable" element={<ByRole admin={<TimetablePage />} teacher={<MyTimetablePage />} />} />
        <Route path="teachers" element={<ByRole admin={<TeachersPage />} />} />
        <Route path="calendar" element={<ByRole admin={<AcademicCalendarPage />} />} />
        <Route path="calendar/:yearId/prepare" element={<ByRole admin={<PrepareYearPage />} />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="teachers/:teacherId" element={<ByRole admin={<TeacherProfilePage />} />} />
        <Route path="*" element={<NotBuiltYet />} />
        <Route path="subjects" element={<ByRole admin={<SubjectsPage />} />} />
      </Route>
      <Route path="platform" element={<RequireSuperAdmin><SchoolAdminLayout /></RequireSuperAdmin>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PlatformDashboardPage />} />
        <Route path="schools" element={<SchoolsPage />} />
        <Route path="schools/:schoolId" element={<SchoolDetailPage />} />
        <Route path="audit-log" element={<AuditLogPage />} />
        <Route path="settings" element={<PlatformSettingsPage />} />
        <Route path="*" element={<NotBuiltYet />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
    </Routes>
  );
}
