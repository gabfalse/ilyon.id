import { Router } from "express";

import {
  getProfile,
  updateProfile,
  uploadBranding,
} from "../controllers/organization.controller.js";

import { updateOrganizationSchema } from "../validators/organization.validator.js";

import { AppError } from "../utils/appError.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireOrganizationOwner } from "../middlewares/organizationOwner.middleware.js";

import {
  verifyOrigin,
  verifyCsrfToken,
} from "../middlewares/csrf.middleware.js";

import {
  uploadOrganizationBranding,
  validateOrganizationBrandingFile,
} from "../middlewares/organizationBrandingUpload.middleware.js";
import { getMyOrganizations } from "../controllers/organizationMembership.controller.js";
const router = Router();

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authenticate);

// ==========================================
// GET MY ORGANIZATIONS
// ==========================================

router.get("/memberships", getMyOrganizations);

// ==========================================
// ORGANIZATION OWNER AUTHORIZATION
// ==========================================

router.use(requireOrganizationOwner);

// ==========================================
// VALIDATE ORGANIZATION UPDATE
// ==========================================

function validateOrganizationUpdate(req, res, next) {
  const result = updateOrganizationSchema.safeParse(req.body);

  if (!result.success) {
    return next(
      new AppError(
        result.error.issues[0]?.message || "Data organisasi tidak valid.",
        400,
      ),
    );
  }

  req.body = result.data;
  return next();
}
// ==========================================
// GET ORGANIZATION PROFILE
// ==========================================

router.get("/profile", getProfile);

// ==========================================
// UPDATE ORGANIZATION PROFILE
// ==========================================

router.put(
  "/profile",
  verifyOrigin,
  verifyCsrfToken,
  validateOrganizationUpdate,
  updateProfile,
);

// ==========================================
// VALIDATE BRANDING TYPE
// ==========================================

function validateBrandingType(req, res, next) {
  if (!["logo", "favicon"].includes(req.params.type)) {
    return next(new AppError("Jenis branding tidak valid.", 400));
  }

  return next();
}

// ==========================================
// UPLOAD LOGO / FAVICON
// ==========================================

router.post(
  "/assets/:type",
  verifyOrigin,
  verifyCsrfToken,
  validateBrandingType,
  uploadOrganizationBranding,
  validateOrganizationBrandingFile,
  uploadBranding,
);

export default router;
