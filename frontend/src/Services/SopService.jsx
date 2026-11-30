import { apiRequest } from "./Api";

// ==========================================
// BASE ENDPOINT
// ==========================================

const BASE_URL = "/api/sops";

// ==========================================
// HELPER
// ==========================================

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, String(value));
    }
  });

  const queryString = query.toString();

  return queryString ? `?${queryString}` : "";
}

function jsonBody(data) {
  return {
    body: JSON.stringify(data),
  };
}

// ==========================================
// 1. KATEGORI SOP
// SUPER ADMIN
// ==========================================

export async function getSopCategories() {
  return apiRequest(`${BASE_URL}/categories`);
}

export async function createSopCategory(payload) {
  return apiRequest(`${BASE_URL}/categories`, {
    method: "POST",
    ...jsonBody(payload),
  });
}

export async function updateSopCategory(categoryId, payload) {
  return apiRequest(`${BASE_URL}/categories/${categoryId}`, {
    method: "PATCH",
    ...jsonBody(payload),
  });
}

// ==========================================
// 2. DOKUMEN SOP - MANAGEMENT
// SUPER ADMIN
// ==========================================

export async function getSops(params = {}) {
  return apiRequest(`${BASE_URL}/management${buildQuery(params)}`);
}

export async function getSopDetail(sopId) {
  return apiRequest(`${BASE_URL}/management/${sopId}`);
}

export async function createSop(payload) {
  return apiRequest(BASE_URL, {
    method: "POST",
    ...jsonBody(payload),
  });
}

export async function updateSop(sopId, payload) {
  return apiRequest(`${BASE_URL}/${sopId}`, {
    method: "PATCH",
    ...jsonBody(payload),
  });
}

// ==========================================
// 3. AUDIENCE SOP
// SUPER ADMIN
// ==========================================

export async function getSopAudienceRoles() {
  return apiRequest(`${BASE_URL}/available-audience-roles`);
}

export async function updateSopAudience(sopId, roleIds) {
  return apiRequest(`${BASE_URL}/${sopId}/audience`, {
    method: "PUT",
    ...jsonBody({ roleIds }),
  });
}

// ==========================================
// 4. REVISI / VERSI SOP
// SUPER ADMIN
// ==========================================

export async function createSopVersion(sopId, payload) {
  return apiRequest(`${BASE_URL}/${sopId}/versions`, {
    method: "POST",
    ...jsonBody(payload),
  });
}

export async function updateSopVersion(sopId, versionId, payload) {
  return apiRequest(`${BASE_URL}/${sopId}/versions/${versionId}`, {
    method: "PATCH",
    ...jsonBody(payload),
  });
}

// ==========================================
// 5. PUBLIKASI SOP
// SUPER ADMIN
// ==========================================

export async function publishSopVersion(
  sopId,
  versionId,
  effectiveDate = null,
) {
  return apiRequest(`${BASE_URL}/${sopId}/versions/${versionId}/publish`, {
    method: "POST",
    ...jsonBody({ effectiveDate }),
  });
}

// ==========================================
// 6. ARSIP SOP
// SUPER ADMIN
// ==========================================

export async function archiveSop(sopId) {
  return apiRequest(`${BASE_URL}/${sopId}/archive`, {
    method: "PATCH",
  });
}

// ==========================================
// 7. SOP UNTUK PEMBACA
// SEMUA ROLE SESUAI AUDIENCE
// ==========================================

export async function getReaderSops(params = {}) {
  return apiRequest(`${BASE_URL}${buildQuery(params)}`);
}

export async function getReaderSopDetail(sopId) {
  return apiRequest(`${BASE_URL}/${sopId}`);
}

// ==========================================
// 8. KONFIRMASI MEMBACA SOP
// ==========================================

export async function acknowledgeSop(sopId) {
  return apiRequest(`${BASE_URL}/${sopId}/acknowledge`, {
    method: "POST",
  });
}

// ==========================================
// 9. ALIAS UNTUK KOMPATIBILITAS
// ==========================================

export const getAllSops = getSops;
export const getSopById = getSopDetail;

export const getSopManagement = getSops;
export const getSopManagementDetail = getSopDetail;
