import { apiRequest } from "./Api";

// ==========================================
// ACADEMIC REPORT: STUDENT RECAP
// ==========================================

export async function getStudentRecapReport(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });

  return apiRequest(`/api/reports/academic/students?${query.toString()}`);
}
