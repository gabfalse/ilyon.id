import { apiRequest } from "./Api";

// ==========================================
// PARENT: DETAIL PROFIL SISWA
// ==========================================

export async function getMyParentStudentProfile(studentId) {
  return apiRequest(
    `/api/parents/me/students/${encodeURIComponent(studentId)}/profile`,
  );
}

// ==========================================
// PARENT: AJUKAN PERUBAHAN PROFIL SISWA
// ==========================================

export async function submitStudentProfileChangeRequest(studentId, payload) {
  return apiRequest(
    `/api/parents/me/students/${encodeURIComponent(studentId)}/profile-change-requests`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// ==========================================
// PARENT: RIWAYAT PENGAJUAN PERUBAHAN PROFIL
// ==========================================

export async function getMyStudentProfileChangeRequests() {
  return apiRequest("/api/parents/me/student-profile-change-requests");
}

// ==========================================
// ADMIN: DAFTAR PENGAJUAN PERUBAHAN PROFIL
// ==========================================

export async function getAdminStudentProfileChangeRequests() {
  return apiRequest("/api/parents/student-profile-change-requests");
}

// ==========================================
// ADMIN: SETUJUI PERUBAHAN PROFIL
// ==========================================

export async function approveStudentProfileChangeRequest(requestId) {
  return apiRequest(
    `/api/parents/student-profile-change-requests/${encodeURIComponent(requestId)}/approve`,
    {
      method: "POST",
    },
  );
}

// ==========================================
// ADMIN: TOLAK PERUBAHAN PROFIL
// ==========================================

export async function rejectStudentProfileChangeRequest(
  requestId,
  reviewNotes,
) {
  return apiRequest(
    `/api/parents/student-profile-change-requests/${encodeURIComponent(requestId)}/reject`,
    {
      method: "POST",
      body: JSON.stringify({ reviewNotes }),
    },
  );
}
