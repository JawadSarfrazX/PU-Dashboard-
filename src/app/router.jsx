import { Routes, Route, Navigate } from "react-router-dom";
import { ROUTES } from "../constants/routes";
import { useAuth } from "../store/AuthContext";
import MainLayout from "../components/layout/MainLayout";
import LoginPage from "../features/auth/pages/LoginPage";
import PortalLayout from "../features/portal/components/PortalLayout";
import PortalPage from "../features/portal/pages/PortalPage";
import PortalCoursesPage from "../features/portal/pages/PortalCoursesPage";
import PortalAcademicsPage from "../features/portal/pages/PortalAcademicsPage";
import DashboardPage from "../features/dashboard/pages/DashboardPage";
import StudentsPage from "../features/students/pages/StudentsPage";
import TeachersPage from "../features/teachers/pages/TeachersPage";
import CoursesPage from "../features/courses/pages/CoursesPage";
import AttendancePage from "../features/attendance/pages/AttendancePage";
import ResultsPage from "../features/results/pages/ResultsPage";
import FeesPage from "../features/fees/pages/FeesPage";
import AssignmentsPage from "../features/assignments/pages/AssignmentsPage";
import StudentAssignmentsPage from "../features/assignments/pages/StudentAssignmentsPage";
import AnnouncementsPage from "../features/announcements/pages/AnnouncementsPage";
import CmsPage from "../features/cms/pages/CmsPage";
import ApplicationsPage from "../features/applications/pages/ApplicationsPage";
import StudentServicesPage from "../features/services/pages/StudentServicesPage";

function Protected({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === "admin" ? ROUTES.dashboard : ROUTES.portal} replace />;
  }
  return children;
}

function PortalAssignments() {
  const { user } = useAuth();
  return user.role === "student" ? <StudentAssignmentsPage /> : <AssignmentsPage />;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path={ROUTES.login} element={<LoginPage />} />

      {/* Student & Teacher Portal */}
      <Route element={<Protected roles={["student", "teacher", "admin"]}><PortalLayout /></Protected>}>
        <Route path={ROUTES.portal} element={<PortalPage />} />
        <Route path={ROUTES.portalCourses} element={<PortalCoursesPage />} />
        <Route path={ROUTES.portalAcademics} element={<PortalAcademicsPage />} />
        <Route path={ROUTES.portalAttendance} element={<Protected roles={["teacher", "admin"]}><AttendancePage /></Protected>} />
        <Route path={ROUTES.portalResults} element={<Protected roles={["teacher", "admin"]}><ResultsPage /></Protected>} />
        <Route path={ROUTES.portalAssignments} element={<Protected roles={["student", "teacher", "admin"]}><PortalAssignments /></Protected>} />
        <Route path={ROUTES.portalNotices} element={<AnnouncementsPage />} />
        <Route path={ROUTES.portalServices} element={<StudentServicesPage />} />
        <Route path={ROUTES.portalCms} element={<CmsPage />} />
      </Route>

      {/* Admin Workspace */}
      <Route element={<Protected roles={["admin"]}><MainLayout /></Protected>}>
        <Route path={ROUTES.dashboard} element={<DashboardPage />} />
        <Route path={ROUTES.students} element={<StudentsPage />} />
        <Route path={ROUTES.teachers} element={<TeachersPage />} />
        <Route path={ROUTES.applications} element={<ApplicationsPage />} />
        <Route path={ROUTES.courses} element={<CoursesPage />} />
        <Route path={ROUTES.attendance} element={<AttendancePage />} />
        <Route path={ROUTES.results} element={<ResultsPage />} />
        <Route path={ROUTES.assignments} element={<AssignmentsPage />} />
        <Route path={ROUTES.announcements} element={<AnnouncementsPage />} />
        <Route path={ROUTES.cms} element={<CmsPage />} />
        <Route path={ROUTES.services} element={<StudentServicesPage />} />
        <Route path={ROUTES.fees} element={<FeesPage />} />
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.dashboard} replace />} />
    </Routes>
  );
}