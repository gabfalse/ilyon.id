import {
  getFinanceDashboard,
  getIncomeTransactions,
  getIncomeTransactionById,
  getIncomeCategories,
  createIncomeTransaction,
  updateIncomeTransaction,
} from "../services/finance.service.js";

// ==========================================
// FINANCE DASHBOARD
// ==========================================

export async function getFinanceDashboardController(req, res, next) {
  try {
    const { period = "this_month", startDate, endDate } = req.validated.query;

    const dashboard = await getFinanceDashboard({
      organizationId: req.organization?.id ?? null,
      branchId: req.activeBranchId ?? null,
      period,
      startDate,
      endDate,
    });

    return res.status(200).json({
      success: true,
      message: "Dashboard keuangan berhasil dimuat.",
      data: dashboard,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// GET INCOME TRANSACTIONS
// ==========================================

export async function getIncomeTransactionsController(req, res, next) {
  try {
    const {
      categoryId,
      status,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.validated.query;

    const result = await getIncomeTransactions({
      organizationId: req.organization?.id ?? null,
      branchId: req.activeBranchId ?? null,
      categoryId,
      status,
      startDate,
      endDate,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Daftar pemasukan berhasil dimuat.",
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// GET INCOME TRANSACTION DETAIL
// ==========================================

export async function getIncomeTransactionDetailController(req, res, next) {
  try {
    const { id } = req.validated.params;

    const transaction = await getIncomeTransactionById({
      id,
      organizationId: req.organization?.id ?? null,
      branchId: req.activeBranchId ?? null,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaksi pemasukan tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Detail pemasukan berhasil dimuat.",
      data: transaction,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// CREATE INCOME TRANSACTION
// ==========================================

export async function createIncomeTransactionController(req, res, next) {
  try {
    const {
      branchId: requestedBranchId,
      categoryId,
      incomeDate,
      description,
      amount,
      paymentMethod,
      referenceNumber,
      notes,
    } = req.validated.body;

    // Admin organisasi memilih cabang.
    // Admin cabang hanya boleh menggunakan cabang aktifnya.
    const branchId = req.organization ? requestedBranchId : req.activeBranchId;

    if (!branchId) {
      return res.status(400).json({
        success: false,
        message: "Cabang wajib dipilih untuk transaksi pemasukan.",
      });
    }

    const transaction = await createIncomeTransaction({
      organizationId: req.organization?.id ?? null,
      branchId,
      categoryId,
      incomeDate,
      description,
      amount,
      paymentMethod,
      referenceNumber,
      notes,
      userId: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Pemasukan berhasil dicatat.",
      data: transaction,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// GET INCOME CATEGORIES
// ==========================================

export async function getIncomeCategoriesController(req, res, next) {
  try {
    const categories = await getIncomeCategories();

    return res.status(200).json({
      success: true,
      message: "Kategori pemasukan berhasil dimuat.",
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// UPDATE INCOME TRANSACTION
// ==========================================

export async function updateIncomeTransactionController(req, res, next) {
  try {
    const { id } = req.validated.params;

    const {
      categoryId,
      incomeDate,
      description,
      amount,
      paymentMethod,
      referenceNumber,
      notes,
    } = req.validated.body;

    const transaction = await updateIncomeTransaction({
      id,
      organizationId: req.organization?.id ?? null,
      branchId: req.activeBranchId ?? null,
      categoryId,
      incomeDate,
      description,
      amount,
      paymentMethod,
      referenceNumber,
      notes,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaksi pemasukan tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pemasukan berhasil diperbarui.",
      data: transaction,
    });
  } catch (error) {
    return next(error);
  }
}
