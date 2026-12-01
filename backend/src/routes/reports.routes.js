import { Router } from "express";

import { getStudentRecapReport } from "../controllers/reports.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// ==========================================
// AUTHORIZATION
// ==========================================

// Laporan sementara hanya dapat diakses Super Admin.
router.use(authenticate, requireRole("super_admin"));

// ==========================================
// ACADEMIC REPORTS
// ==========================================

// Rekap Data Siswa
router.get("/academic/students", getStudentRecapReport);

export default router;
