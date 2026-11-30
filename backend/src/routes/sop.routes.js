import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import {
  verifyOrigin,
  verifyCsrfToken,
} from "../middlewares/csrf.middleware.js";
import { validateRequest } from "../middlewares/validate.middleware.js";

import {
  listSopCategories,
  createSopCategoryController,
  updateSopCategoryController,
  listSops,
  getSopDetail,
  createSopController,
  updateSopController,
  updateSopAudienceController,
  listSopAudienceRoles,
  createSopVersionController,
  updateSopVersionController,
  publishSopVersionController,
  archiveSopController,
  listReaderSops,
  getReaderSopDetail,
  acknowledgeReaderSop,
} from "../controllers/sop.controller.js";

import {
  uuidParamSchema,
  sopVersionParamsSchema,
  createSopCategorySchema,
  updateSopCategorySchema,
  createSopSchema,
  updateSopSchema,
  createSopVersionSchema,
  updateSopVersionSchema,
  publishSopSchema,
  updateSopAudienceSchema,
  listSopQuerySchema,
} from "../validators/sop.validator.js";

const router = Router();

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authenticate);

// ==========================================
// AUTHORIZATION
// ==========================================

const superAdminOnly = requireRole("super_admin");

// ==========================================
// SOP MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

// ------------------------------------------
// KATEGORI SOP
// ------------------------------------------

router.get("/categories", superAdminOnly, listSopCategories);

router.post(
  "/categories",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(createSopCategorySchema),
  createSopCategoryController,
);

router.patch(
  "/categories/:id",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  validateRequest(updateSopCategorySchema),
  updateSopCategoryController,
);

// ------------------------------------------
// DAFTAR SOP UNTUK MANAGEMENT
// ------------------------------------------

router.get(
  "/management",
  superAdminOnly,
  validateRequest(listSopQuerySchema, "query"),
  listSops,
);

router.get(
  "/management/:id",
  superAdminOnly,
  validateRequest(uuidParamSchema, "params"),
  getSopDetail,
);

// ------------------------------------------
// DOKUMEN SOP
// ------------------------------------------

router.post(
  "/",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(createSopSchema),
  createSopController,
);

router.patch(
  "/:id",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  validateRequest(updateSopSchema),
  updateSopController,
);

// ------------------------------------------
// DAFTAR ROLE YANG TERSEDIA UNTUK AUDIENCE SOP
// ------------------------------------------

router.get("/available-audience-roles", superAdminOnly, listSopAudienceRoles);

// ------------------------------------------
// HAK AKSES PEMBACA SOP
// ------------------------------------------

router.put(
  "/:id/audience",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  validateRequest(updateSopAudienceSchema),
  updateSopAudienceController,
);

// ------------------------------------------
// REVISI SOP
// ------------------------------------------

router.post(
  "/:id/versions",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  validateRequest(createSopVersionSchema),
  createSopVersionController,
);

router.patch(
  "/:id/versions/:versionId",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(sopVersionParamsSchema, "params"),
  validateRequest(updateSopVersionSchema),
  updateSopVersionController,
);

// ------------------------------------------
// PUBLIKASI SOP
// SUPER ADMIN LANGSUNG MEMPUBLIKASIKAN
// ------------------------------------------

router.post(
  "/:id/versions/:versionId/publish",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(sopVersionParamsSchema, "params"),
  validateRequest(publishSopSchema),
  publishSopVersionController,
);

// ------------------------------------------
// ARSIP SOP
// ------------------------------------------

router.patch(
  "/:id/archive",
  superAdminOnly,
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  archiveSopController,
);

// ==========================================
// SOP READER
// SEMUA ROLE YANG TERDAFTAR
// AKSES DOKUMEN TETAP DIBATASI AUDIENCE
// ==========================================

// Daftar SOP yang dapat dibaca oleh role pengguna
router.get("/", validateRequest(listSopQuerySchema, "query"), listReaderSops);

// Detail SOP berdasarkan hak akses pembaca
router.get(
  "/:id",
  validateRequest(uuidParamSchema, "params"),
  getReaderSopDetail,
);

// Konfirmasi bahwa pengguna telah membaca SOP
router.post(
  "/:id/acknowledge",
  verifyOrigin,
  verifyCsrfToken,
  validateRequest(uuidParamSchema, "params"),
  acknowledgeReaderSop,
);

export default router;
