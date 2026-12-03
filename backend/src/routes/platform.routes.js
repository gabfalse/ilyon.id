import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requirePlatformAdmin } from "../middlewares/platformAdmin.middleware.js";
import { getPlatformDashboardStats } from "../services/platform.service.js";

const router = Router();

// ==========================================
// PLATFORM ADMIN ROUTES
// ==========================================

router.use(authenticate);
router.use(requirePlatformAdmin);

// ==========================================
// DASHBOARD STATISTICS
// GET /api/platform/dashboard
// ==========================================

router.get("/dashboard", async (req, res, next) => {
  try {
    const stats = await getPlatformDashboardStats();

    return res.status(200).json({
      success: true,
      message: "Statistik dashboard platform berhasil diambil.",
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
