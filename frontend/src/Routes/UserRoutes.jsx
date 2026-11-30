import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "../Components/ProtectedRoute";
import UserDashboardLayout from "../Layouts/UserDashboardLayout";

import UserDashboard from "../Pages/User/Dashboard";
import AccountSettings from "../Pages/Account/AccountSettings";
import ReaderSop from "../Pages/Shared/SOP/ReaderSop";

// Layanan data anak untuk akun USER
import ParentDashboard from "../Pages/Parent/ParentDashboard";
import DataAnak from "../Pages/Parent/DataAnak";
import StudentRegistration from "../Pages/Parent/StudentRegistration";
import ParentAttendance from "../Pages/Parent/ParentAttendance";
import EditStudent from "../Pages/Parent/EditStudent";

export default function UserRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
        <Route element={<UserDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          {/* DASHBOARD USER */}
          <Route path="dashboard" element={<UserDashboard />} />

          {/* LAYANAN DATA ANAK */}
          <Route path="layanan-anak" element={<ParentDashboard />} />
          <Route path="data-anak" element={<DataAnak />} />
          <Route path="data-anak/:studentId/edit" element={<EditStudent />} />
          <Route path="pendaftaran-anak" element={<StudentRegistration />} />
          <Route path="kehadiran" element={<ParentAttendance />} />

          {/* INFORMASI DAN DOKUMEN */}
          <Route path="sop" element={<ReaderSop />} />

          {/* PENGATURAN AKUN */}
          <Route path="pengaturan-akun" element={<AccountSettings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/user/dashboard" replace />} />
    </Routes>
  );
}
