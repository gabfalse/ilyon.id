import { apiRequest } from "./Api";

const BASE_URL = "/api/organization";

// ==========================================
// GET ORGANIZATION PROFILE
// ==========================================

export async function getOrganizationProfile() {
  return apiRequest(`${BASE_URL}/profile`);
}

// ==========================================
// UPDATE ORGANIZATION PROFILE & BRANDING
// ==========================================

export async function updateOrganizationProfile(data) {
  return apiRequest(`${BASE_URL}/profile`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// ==========================================
// UPLOAD ORGANIZATION LOGO / FAVICON
// ==========================================

export async function uploadOrganizationBranding(type, file) {
  if (!["logo", "favicon"].includes(type)) {
    throw new Error("Jenis branding tidak valid.");
  }

  const formData = new FormData();

  formData.append(type, file);

  return apiRequest(`/api/organization/assets/${type}`, {
    method: "POST",
    body: formData,
  });
}

// ==========================================
// GET MY ORGANIZATIONS
// ==========================================

export async function getMyOrganizations() {
  return apiRequest(`${BASE_URL}/memberships`);
}
