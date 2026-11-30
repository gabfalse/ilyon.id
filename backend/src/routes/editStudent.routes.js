import { Router } from "express";
import { z } from "zod";

import {
  getMyParentStudentProfile,
  submitStudentProfileChangeRequest,
  getMyStudentProfileChangeRequests,
  listStudentProfileChangeRequests,
  approveStudentProfileChangeRequestController,
  rejectStudentProfileChangeRequestController,
} from "../controllers/editStudent.controller.js";

import { resolveActiveBranch } from "../middlewares/activeBranch.middleware.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  verifyOrigin,
  verifyCsrfToken,
} from "../middlewares/csrf.middleware.js";

import {
  createStudentProfileChangeRequestSchema,
  rejectStudentProfileChangeRequestSchema,
} from "../validators/parent.validator.js";

const router = Router();

// ==========================================
// VALIDASI REQUEST BODY
// ==========================================

function validate(schema) {
  return function (req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Data yang dikirim tidak valid.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    req.body = result.data;
    return next();
  };
}

// ==========================================
// VALIDASI UUID PARAMETER
// ==========================================

function validateParams(schema) {
  return function (req, res, next) {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Parameter ID tidak valid.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    return next();
  };
}

const studentIdSchema = z.object({
  studentId: z.uuid(),
});

const requestIdSchema = z.object({
  requestId: z.uuid(),
});

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authenticate);

// ==========================================
// USER: DETAIL PROFIL SISWA
// ==========================================

router.get(
  "/me/students/:studentId/profile",
  requireRole("user"),
  validateParams(studentIdSchema),
  getMyParentStudentProfile,
);

// ==========================================
// USER: MENGAJUKAN PERUBAHAN PROFIL SISWA
// ==========================================

router.post(
  "/me/students/:studentId/profile-change-requests",
  requireRole("user"),
  verifyOrigin,
  verifyCsrfToken,
  validateParams(studentIdSchema),
  validate(createStudentProfileChangeRequestSchema),
  submitStudentProfileChangeRequest,
);

// ==========================================
// USER: RIWAYAT PENGAJUAN PERUBAHAN PROFIL
// ==========================================

router.get(
  "/me/student-profile-change-requests",
  requireRole("user"),
  getMyStudentProfileChangeRequests,
);

// ==========================================
// ADMIN: AKSES PENGAJUAN PERUBAHAN PROFIL
// ==========================================

router.use(
  "/student-profile-change-requests",
  requireRole("super_admin", "branch_admin"),
  resolveActiveBranch,
);

// ==========================================
// ADMIN: DAFTAR PENGAJUAN PERUBAHAN PROFIL
// ==========================================

router.get(
  "/student-profile-change-requests",
  listStudentProfileChangeRequests,
);

// ==========================================
// ADMIN: MENYETUJUI PERUBAHAN PROFIL
// ==========================================

router.post(
  "/student-profile-change-requests/:requestId/approve",
  verifyOrigin,
  verifyCsrfToken,
  validateParams(requestIdSchema),
  approveStudentProfileChangeRequestController,
);

// ==========================================
// ADMIN: MENOLAK PERUBAHAN PROFIL
// ==========================================

router.post(
  "/student-profile-change-requests/:requestId/reject",
  verifyOrigin,
  verifyCsrfToken,
  validateParams(requestIdSchema),
  validate(rejectStudentProfileChangeRequestSchema),
  rejectStudentProfileChangeRequestController,
);

export default router;
