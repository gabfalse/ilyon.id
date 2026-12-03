import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "../Components/ProtectedRoute";
import PlatformLayout from "../Layouts/PlatformLayout";
import Dashboard from "../Pages/Platform/Dashboard";

// ==========================================
// PLATFORM ADMIN ROUTES
// ==========================================

export default function PlatformRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={["platform_admin"]} />}>
        <Route element={<PlatformLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          {/* Dashboard Platform */}
          <Route path="dashboard" element={<Dashboard />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
