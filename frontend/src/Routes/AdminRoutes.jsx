import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "../Components/ProtectedRoute";
import DashboardLayout from "../Layouts/DashboardLayout";

// ==========================================
// ADMIN PAGES
// ==========================================

import Dashboard from "../Pages/Admin/Dashboard";
import BranchPage from "../Pages/Admin/Branches/BranchPage";

import StudentPage from "../Pages/Admin/Students/StudentPage";
import StudentProfileChangeRequestsPage from "../Pages/Admin/Students/StudentProfileChangeRequestsPage";

import EnrollmentPage from "../Pages/Admin/Enrollments/EnrollmentPage";
import EnrollmentContractPage from "../Pages/Admin/EnrollmentContracts/EnrollmentContractPage";
import ParentStudentClaimsPage from "../Pages/Admin/Parents/ParentStudentClaimsPage";

import TutorPage from "../Pages/Admin/Tutors/TutorPage";
import StaffPage from "../Pages/Admin/Staff/StaffPage";
import RecruitmentPage from "../Pages/Admin/Recruitment/RecruitmentPage";
import UserManagementPage from "../Pages/Admin/UserManagement/UserManagementPage";

import ProgramPage from "../Pages/Admin/Programs/ProgramPage";
import SubjectPage from "../Pages/Admin/Subjects/SubjectPage";
import AcademicReportPage from "../Pages/Admin/Reports/AcademicReportPage";

import SopManagement from "../Pages/Admin/SOP/SopManagement";
import SopCategoryManagement from "../Pages/Admin/SOP/SopCategoryManagement";
import SopDetail from "../Pages/Admin/SOP/SopDetail";

import FinanceDashboard from "../Pages/Admin/Finance/FinanceDashboard";

import OrganizationSettings from "../Pages/Admin/OrganizationSettings";

// ==========================================
// ADMIN ROUTES
// ==========================================

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={["super_admin"]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          {/* Dashboard */}
          <Route path="dashboard" element={<Dashboard />} />

          {/* Academic Reports */}
          <Route path="reports/academic" element={<AcademicReportPage />} />

          {/* Branches */}
          <Route path="branches" element={<BranchPage />} />

          {/* Students */}
          <Route path="students" element={<StudentPage />} />

          {/* Student Profile Change Requests */}
          <Route
            path="student-profile-change-requests"
            element={<StudentProfileChangeRequestsPage />}
          />

          {/* Enrollments */}
          <Route path="enrollments" element={<EnrollmentPage />} />

          {/* Enrollment Contracts */}
          <Route
            path="enrollment-contracts"
            element={<EnrollmentContractPage />}
          />

          {/* Parent Student Claims */}
          <Route
            path="parents"
            element={<Navigate to="/admin/parent-student-claims" replace />}
          />

          <Route
            path="parent-student-claims"
            element={<ParentStudentClaimsPage />}
          />

          {/* Tutors */}
          <Route path="tutors" element={<TutorPage />} />

          {/* Staff */}
          <Route path="staff" element={<StaffPage />} />

          {/* Subjects */}
          <Route path="subjects" element={<SubjectPage />} />

          {/* Programs */}
          <Route path="programs" element={<ProgramPage />} />

          {/* Recruitment */}
          <Route path="recruitment" element={<RecruitmentPage />} />

          {/* User Management */}
          <Route path="users" element={<UserManagementPage />} />

          {/* SOP */}
          <Route path="sop-management" element={<SopManagement />} />

          <Route path="sop-categories" element={<SopCategoryManagement />} />

          <Route path="sop-management/:id" element={<SopDetail />} />

          {/* Finance */}
          <Route path="finance" element={<FinanceDashboard />} />
          {/* Organization Settings */}
          <Route
            path="organization-settings"
            element={<OrganizationSettings />}
          />
        </Route>
      </Route>

      {/* Not Found */}
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
