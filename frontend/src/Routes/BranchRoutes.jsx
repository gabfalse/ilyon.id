import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "../Components/ProtectedRoute";
import DashboardLayout from "../Layouts/DashboardLayout";

import BranchAdminDashboard from "../Pages/BranchAdmin/Dashboard";
import SubjectPage from "../Pages/Admin/Subjects/SubjectPage";
import ParentStudentClaimsPage from "../Pages/Admin/Parents/ParentStudentClaimsPage";
import StudentProfileChangeRequestsPage from "../Pages/Admin/Students/StudentProfileChangeRequestsPage";
import FinanceDashboard from "../Pages/Admin/Finance/FinanceDashboard";

export default function BranchRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={["branch_admin"]} />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<BranchAdminDashboard />} />

          <Route
            path="parent-student-claims"
            element={<ParentStudentClaimsPage />}
          />

          <Route
            path="student-profile-change-requests"
            element={<StudentProfileChangeRequestsPage />}
          />

          {/* Finance */}
          <Route path="finance" element={<FinanceDashboard />} />

          <Route path="subjects" element={<SubjectPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
