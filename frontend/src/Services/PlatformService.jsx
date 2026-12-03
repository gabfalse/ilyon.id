import { apiRequest } from "./Api";

// ==========================================
// PLATFORM DASHBOARD
// ==========================================

export async function getPlatformDashboard() {
  return apiRequest("/api/platform/dashboard");
}
