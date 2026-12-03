import { Router } from "express";

import {
  getFinanceDashboardController,
  getIncomeTransactionsController,
  getIncomeTransactionDetailController,
  createIncomeTransactionController,
  updateIncomeTransactionController,
  getIncomeCategoriesController,
} from "../controllers/finance.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireFinanceAccess } from "../middlewares/financeAccess.middleware.js";
import { validateRequest } from "../middlewares/validate.middleware.js";

import {
  financeDashboardQuerySchema,
  incomeListQuerySchema,
  createIncomeSchema,
  updateIncomeSchema,
  incomeIdParamSchema,
} from "../validators/finance.validator.js";

// ==========================================
// ROUTER
// ==========================================

const router = Router();

// ==========================================
// AUTHORIZATION
// ==========================================

router.use(authenticate);
router.use(requireFinanceAccess);

// ==========================================
// FINANCE DASHBOARD
// ==========================================

router.get(
  "/dashboard",
  validateRequest(financeDashboardQuerySchema, "query"),
  getFinanceDashboardController,
);

// ==========================================
// INCOME TRANSACTIONS
// ==========================================

// Daftar pemasukan
router.get(
  "/incomes",
  validateRequest(incomeListQuerySchema, "query"),
  getIncomeTransactionsController,
);

// Tambah pemasukan
router.post(
  "/incomes",
  validateRequest(createIncomeSchema, "body"),
  createIncomeTransactionController,
);

// Detail pemasukan
router.get(
  "/incomes/:id",
  validateRequest(incomeIdParamSchema, "params"),
  getIncomeTransactionDetailController,
);

// Edit pemasukan
router.patch(
  "/incomes/:id",
  validateRequest(incomeIdParamSchema, "params"),
  validateRequest(updateIncomeSchema, "body"),
  updateIncomeTransactionController,
);

// Kategori pemasukan
router.get("/income-categories", getIncomeCategoriesController);

export default router;
