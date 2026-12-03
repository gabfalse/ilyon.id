import {
  getOrganizationProfile,
  updateOrganization,
} from "../services/organization.service.js";

import { uploadOrganizationBranding } from "../services/organizationBranding.service.js";

// ==========================================
// GET ORGANIZATION PROFILE
// ==========================================

export async function getProfile(req, res, next) {
  try {
    const profile = await getOrganizationProfile(req.organization.id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        code: "ORGANIZATION_PROFILE_NOT_FOUND",
        message: "Profil organisasi tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profil organisasi berhasil diambil.",
      data: profile,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// UPDATE ORGANIZATION PROFILE & BRANDING
// ==========================================

export async function updateProfile(req, res, next) {
  try {
    await updateOrganization(req.organization.id, req.body);

    const profile = await getOrganizationProfile(req.organization.id);

    return res.status(200).json({
      success: true,
      message: "Profil organisasi berhasil diperbarui.",
      data: profile,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// UPLOAD ORGANIZATION LOGO / FAVICON
// ==========================================

export async function uploadBranding(req, res, next) {
  try {
    const result = await uploadOrganizationBranding({
      organizationId: req.organization.id,
      userId: req.user.id,
      type: req.params.type,
      file: req.file,
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });

    const profile = await getOrganizationProfile(req.organization.id);

    return res.status(200).json({
      success: true,
      message:
        result.type === "logo"
          ? "Logo organisasi berhasil diperbarui."
          : "Favicon organisasi berhasil diperbarui.",
      data: profile,
    });
  } catch (error) {
    return next(error);
  }
}
