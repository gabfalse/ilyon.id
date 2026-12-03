import { randomBytes } from "node:crypto";
import { pool } from "../config/database.js";

// ==========================================
// CONSTANTS
// ==========================================

const FINANCE_TIMEZONE = "Asia/Jakarta";

const VALID_PERIODS = [
  "today",
  "this_week",
  "this_month",
  "last_month",
  "this_year",
  "custom",
  "all_time",
];

// ==========================================
// DATE HELPERS
// ==========================================

function addDays(date, days) {
  const dateString =
    date instanceof Date
      ? date.toISOString().slice(0, 10)
      : String(date).slice(0, 10);

  const [year, month, day] = dateString.split("-").map(Number);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new Error(`Tanggal tidak valid pada addDays: ${String(date)}`);
  }

  const result = new Date(Date.UTC(year, month - 1, day));

  result.setUTCDate(result.getUTCDate() + days);

  return result.toISOString().slice(0, 10);
}

function addMonths(date, months) {
  const [year, month, day] = String(date).slice(0, 10).split("-").map(Number);

  const targetDate = new Date(Date.UTC(year, month - 1 + months, 1));

  const targetYear = targetDate.getUTCFullYear();
  const targetMonth = targetDate.getUTCMonth();

  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();

  const safeDay = Math.min(day, lastDay);

  return [
    targetYear,
    String(targetMonth + 1).padStart(2, "0"),
    String(safeDay).padStart(2, "0"),
  ].join("-");
}

/**
 * Membuat filter akses data berdasarkan organisasi dan/atau cabang.
 *
 * organizationId:
 *   Membatasi data ke seluruh cabang dalam satu organisasi.
 *
 * branchId:
 *   Membatasi data ke satu cabang tertentu.
 *
 * values:
 *   Array parameter query PostgreSQL yang sedang disusun.
 *
 * alias:
 *   Alias tabel transaksi yang memiliki branch_id.
 */
function addFinanceScope(
  filters,
  values,
  { organizationId = null, branchId = null } = {},
  alias,
) {
  if (branchId) {
    values.push(branchId);
    filters.push(`${alias}.branch_id = $${values.length}`);
  }

  if (organizationId) {
    values.push(organizationId);

    filters.push(`
      EXISTS (
        SELECT 1
        FROM branches finance_scope_branch
        WHERE finance_scope_branch.id = ${alias}.branch_id
          AND finance_scope_branch.organization_id = $${values.length}
          AND finance_scope_branch.is_active = TRUE
      )
    `);
  }

  return filters;
}

// ==========================================
// FINANCE DASHBOARD
// ==========================================

export async function getFinanceDashboard({
  organizationId = null,
  branchId = null,
  period = "this_month",
  startDate,
  endDate,
} = {}) {
  if (!VALID_PERIODS.includes(period)) {
    throw new Error("Periode dashboard tidak valid.");
  }

  if (period === "custom" && (!startDate || !endDate || startDate > endDate)) {
    throw new Error("Rentang tanggal custom tidak valid.");
  }

  const dateRow = dateResult.rows[0];

  const {
    today,
    week_start: weekStart,
    month_start: monthStart,
    year_start: yearStart,
  } = dateRow;

  // ------------------------------------------
  // 2. BUILD SCOPE FILTERS
  // ------------------------------------------

  function buildScope(alias, initialValues = []) {
    const values = [...initialValues];
    const filters = [];

    addFinanceScope(filters, values, { organizationId, branchId }, alias);

    return {
      values,
      filter: filters.length ? `AND ${filters.join(" AND ")}` : "",
    };
  }

  // ------------------------------------------
  // 3. VERIFIED PAYMENTS
  // ------------------------------------------

  const paymentScope = buildScope("p", [FINANCE_TIMEZONE]);
  let paymentPeriodFilter = "";

  if (rangeStart && rangeEnd) {
    paymentScope.values.push(rangeStart, rangeEnd);

    paymentPeriodFilter = `
      AND (p.paid_at AT TIME ZONE $1) >= $${paymentScope.values.length - 1}::date
      AND (p.paid_at AT TIME ZONE $1) < ($${paymentScope.values.length}::date + INTERVAL '1 day')
    `;
  }

  const paymentResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(p.amount), 0) AS total,
        COUNT(*)::int AS count
      FROM payments p
      WHERE p.status = 'verified'
        ${paymentScope.filter}
        ${paymentPeriodFilter}
    `,
    paymentScope.values,
  );

  // ------------------------------------------
  // 4. APPROVED MANUAL INCOME
  // ------------------------------------------

  const manualIncomeScope = buildScope("i");
  let manualIncomePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    manualIncomeScope.values.push(rangeStart, rangeEnd);

    manualIncomePeriodFilter = `
      AND i.income_date >= $${manualIncomeScope.values.length - 1}::date
      AND i.income_date <= $${manualIncomeScope.values.length}::date
    `;
  }

  const manualIncomeResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(i.amount), 0) AS total,
        COUNT(*)::int AS count
      FROM income_transactions i
      WHERE i.status = 'approved'
        ${manualIncomeScope.filter}
        ${manualIncomePeriodFilter}
    `,
    manualIncomeScope.values,
  );

  // ------------------------------------------
  // 5. APPROVED EXPENSES
  // ------------------------------------------

  const expenseScope = buildScope("e");
  let expensePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    expenseScope.values.push(rangeStart, rangeEnd);

    expensePeriodFilter = `
      AND e.expense_date >= $${expenseScope.values.length - 1}::date
      AND e.expense_date <= $${expenseScope.values.length}::date
    `;
  }

  const expenseResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(e.amount), 0) AS total,
        COUNT(*)::int AS count
      FROM expenses e
      WHERE e.status = 'approved'
        ${expenseScope.filter}
        ${expensePeriodFilter}
    `,
    expenseScope.values,
  );

  // ------------------------------------------
  // 6. ISSUED INVOICES
  // ------------------------------------------

  const invoiceScope = buildScope("inv");
  let invoicePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    invoiceScope.values.push(rangeStart, rangeEnd);

    invoicePeriodFilter = `
      AND inv.issue_date >= $${invoiceScope.values.length - 1}::date
      AND inv.issue_date <= $${invoiceScope.values.length}::date
    `;
  }

  const invoiceResult = await pool.query(
    `
      SELECT
        COUNT(*)::int AS count,
        COALESCE(SUM(inv.total_amount), 0) AS total
      FROM invoices inv
      WHERE inv.status NOT IN ('draft', 'cancelled')
        ${invoiceScope.filter}
        ${invoicePeriodFilter}
    `,
    invoiceScope.values,
  );

  // ------------------------------------------
  // 7. CURRENT RECEIVABLES
  // ------------------------------------------

  const receivableScope = buildScope("r", [FINANCE_TIMEZONE]);

  const receivableResult = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(r.total_amount - r.paid_amount),
          0
        ) AS total,

        COALESCE(
          SUM(r.total_amount - r.paid_amount) FILTER (
            WHERE r.due_date < (NOW() AT TIME ZONE $1)::date
          ),
          0
        ) AS overdue,

        COUNT(*) FILTER (
          WHERE r.due_date < (NOW() AT TIME ZONE $1)::date
        )::int AS "overdueCount"

      FROM invoices r
      WHERE r.status IN ('unpaid', 'partial', 'overdue')
        AND r.total_amount > r.paid_amount
        ${receivableScope.filter}
    `,
    receivableScope.values,
  );

  // ------------------------------------------
  // 8. TRENDS
  // ------------------------------------------

  const trendValues = [FINANCE_TIMEZONE];

  const paymentTrendFilters = [];
  addFinanceScope(
    paymentTrendFilters,
    trendValues,
    { organizationId, branchId },
    "p",
  );

  const incomeTrendFilters = [];
  addFinanceScope(
    incomeTrendFilters,
    trendValues,
    { organizationId, branchId },
    "i",
  );

  const expenseTrendFilters = [];
  addFinanceScope(
    expenseTrendFilters,
    trendValues,
    { organizationId, branchId },
    "e",
  );

  let trendDateFilter = "";

  if (rangeStart && rangeEnd) {
    trendValues.push(rangeStart, rangeEnd);

    trendDateFilter = `
      AND transaction_date >= $${trendValues.length - 1}::date
      AND transaction_date <= $${trendValues.length}::date
    `;
  }

  const trendResult = await pool.query(
    `
      WITH transactions AS (
        SELECT
          (p.paid_at AT TIME ZONE $1)::date AS transaction_date,
          p.amount AS income,
          0::numeric AS expense
        FROM payments p
        WHERE p.status = 'verified'
          ${paymentTrendFilters.length ? `AND ${paymentTrendFilters.join(" AND ")}` : ""}

        UNION ALL

        SELECT
          i.income_date AS transaction_date,
          i.amount AS income,
          0::numeric AS expense
        FROM income_transactions i
        WHERE i.status = 'approved'
          ${incomeTrendFilters.length ? `AND ${incomeTrendFilters.join(" AND ")}` : ""}

        UNION ALL

        SELECT
          e.expense_date AS transaction_date,
          0::numeric AS income,
          e.amount AS expense
        FROM expenses e
        WHERE e.status = 'approved'
          ${expenseTrendFilters.length ? `AND ${expenseTrendFilters.join(" AND ")}` : ""}
      )

      SELECT
        transaction_date AS date,
        COALESCE(SUM(income), 0) AS income,
        COALESCE(SUM(expense), 0) AS expense
      FROM transactions
      WHERE TRUE
        ${trendDateFilter}
      GROUP BY transaction_date
      ORDER BY transaction_date ASC
    `,
    trendValues,
  );

  // ------------------------------------------
  // 9. RESPONSE
  // ------------------------------------------

  return {
    period: {
      type: period,
      startDate: rangeStart,
      endDate: rangeEnd,
      timezone: FINANCE_TIMEZONE,
    },

    income: {
      total:
        Number(paymentResult.rows[0].total) +
        Number(manualIncomeResult.rows[0].total),

      transactionCount:
        paymentResult.rows[0].count + manualIncomeResult.rows[0].count,
    },

    expenses: {
      total: Number(expenseResult.rows[0].total),
      transactionCount: expenseResult.rows[0].count,
    },

    invoices: {
      total: Number(invoiceResult.rows[0].total),
      count: invoiceResult.rows[0].count,
    },

    receivables: {
      total: Number(receivableResult.rows[0].total),
      overdue: Number(receivableResult.rows[0].overdue),
      overdueCount: receivableResult.rows[0].overdueCount,
    },

    trends: trendResult.rows.map((row) => ({
      date: row.date,
      income: Number(row.income),
      expense: Number(row.expense),
    })),
  };
}

// ==========================================
// INCOME TRANSACTION HELPERS
// ==========================================

function generateIncomeNumber() {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: FINANCE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replaceAll("-", "");

  const random = randomBytes(4).toString("hex").toUpperCase();

  return `INC-${date}-${random}`;
}

// ==========================================
// GET INCOME TRANSACTIONS
// ==========================================

export async function getIncomeTransactions({
  organizationId = null,
  branchId = null,
  categoryId = null,
  status = null,
  startDate = null,
  endDate = null,
  page = 1,
  limit = 10,
} = {}) {
  // ------------------------------------------
  // 1. BUILD FILTERS
  // ------------------------------------------

  const values = [];
  const filters = [];

  // Batasi berdasarkan organisasi dan/atau cabang.
  addFinanceScope(filters, values, { organizationId, branchId }, "i");

  if (categoryId) {
    values.push(categoryId);
    filters.push(`i.category_id = $${values.length}`);
  }

  if (status) {
    values.push(status);
    filters.push(`i.status = $${values.length}`);
  }

  if (startDate) {
    values.push(startDate);
    filters.push(`i.income_date >= $${values.length}::date`);
  }

  if (endDate) {
    values.push(endDate);
    filters.push(`i.income_date <= $${values.length}::date`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";

  // ------------------------------------------
  // 2. COUNT TRANSACTIONS
  // ------------------------------------------

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total

      FROM income_transactions i

      ${whereClause}
    `,
    values,
  );

  // ------------------------------------------
  // 3. PAGINATION
  // ------------------------------------------

  const offset = (page - 1) * limit;

  const dataValues = [...values, limit, offset];

  // ------------------------------------------
  // 4. GET TRANSACTION DATA
  // ------------------------------------------

  const result = await pool.query(
    `
      SELECT
        i.id,
        i.income_number,
        i.branch_id,
        i.category_id,
        c.category_name,
        i.income_date,
        i.description,
        i.amount,
        i.payment_method,
        i.reference_number,
        i.status,
        i.recorded_by,
        i.approved_by,
        i.notes,
        i.created_at,
        i.updated_at

      FROM income_transactions i

      LEFT JOIN income_categories c
        ON c.id = i.category_id

      ${whereClause}

      ORDER BY i.income_date DESC, i.created_at DESC

      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    dataValues,
  );

  // ------------------------------------------
  // 5. RESPONSE
  // ------------------------------------------

  const total = countResult.rows[0].total;

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ==========================================
// GET INCOME CATEGORIES
// ==========================================

export async function getIncomeCategories() {
  const result = await pool.query(
    `
      SELECT
        id,
        category_name,
        description

      FROM income_categories

      WHERE is_active = TRUE

      ORDER BY category_name ASC
    `,
  );

  return result.rows;
}

// ==========================================
// GET INCOME TRANSACTION DETAIL
// ==========================================

// ==========================================
// GET INCOME TRANSACTION DETAIL
// ==========================================

export async function getIncomeTransactionById({
  id,
  organizationId = null,
  branchId = null,
} = {}) {
  const values = [id];
  const filters = ["i.id = $1"];

  addFinanceScope(filters, values, { organizationId, branchId }, "i");

  const result = await pool.query(
    `
      SELECT
        i.*,
        c.category_name

      FROM income_transactions i

      LEFT JOIN income_categories c
        ON c.id = i.category_id

      WHERE ${filters.join(" AND ")}

      LIMIT 1
    `,
    values,
  );

  return result.rows[0] || null;
}
// ==========================================
// VALIDATE INCOME CATEGORY
// ==========================================

async function validateIncomeCategory(categoryId) {
  if (!categoryId) return;

  const result = await pool.query(
    `
      SELECT id
      FROM income_categories
      WHERE id = $1
        AND is_active = TRUE
      LIMIT 1
    `,
    [categoryId],
  );

  if (!result.rows.length) {
    const error = new Error(
      "Kategori pemasukan tidak ditemukan atau sudah dinonaktifkan.",
    );

    error.statusCode = 400;
    throw error;
  }
}

// ==========================================
// VALIDATE ACTIVE BRANCH
// ==========================================

// ==========================================
// VALIDATE ACTIVE BRANCH
// ==========================================

async function validateActiveBranch(branchId, organizationId = null) {
  if (!branchId) {
    const error = new Error("Cabang wajib dipilih.");
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    `
      SELECT id
      FROM branches
      WHERE id = $1
        AND is_active = TRUE
        AND (
          $2::uuid IS NULL
          OR organization_id = $2::uuid
        )
      LIMIT 1
    `,
    [branchId, organizationId],
  );

  if (!result.rows.length) {
    const error = new Error(
      "Cabang tidak ditemukan, tidak aktif, atau bukan bagian dari organisasi Anda.",
    );

    error.statusCode = 400;
    throw error;
  }
}

// ==========================================
// CREATE INCOME TRANSACTION
// ==========================================

export async function createIncomeTransaction({
  organizationId = null,
  branchId,
  categoryId = null,
  incomeDate,
  description,
  amount,
  paymentMethod,
  referenceNumber = null,
  notes = null,
  userId,
}) {
  await validateActiveBranch(branchId, organizationId);
  await validateIncomeCategory(categoryId);

  const incomeNumber = generateIncomeNumber();

  const result = await pool.query(
    `
      INSERT INTO income_transactions (
        income_number,
        branch_id,
        category_id,
        income_date,
        description,
        amount,
        payment_method,
        reference_number,
        status,
        recorded_by,
        approved_by,
        notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        'approved', $9, $9, $10
      )
      RETURNING *
    `,
    [
      incomeNumber,
      branchId,
      categoryId,
      incomeDate,
      description,
      amount,
      paymentMethod,
      referenceNumber,
      userId,
      notes,
    ],
  );

  return result.rows[0];
}

// ==========================================
// UPDATE INCOME TRANSACTION
// ==========================================

export async function updateIncomeTransaction({
  id,
  organizationId = null,
  branchId = null,
  categoryId,
  incomeDate,
  description,
  amount,
  paymentMethod,
  referenceNumber,
  notes,
}) {
  // ==========================================
  // VALIDASI TRANSAKSI DAN SCOPE AKSES
  // ==========================================

  const existingValues = [id];
  const existingFilters = ["i.id = $1"];

  addFinanceScope(
    existingFilters,
    existingValues,
    { organizationId, branchId },
    "i",
  );

  const existingResult = await pool.query(
    `
      SELECT
        i.id,
        i.branch_id,
        i.status
      FROM income_transactions i
      INNER JOIN branches b
        ON b.id = i.branch_id
      WHERE ${existingFilters.join(" AND ")}
        AND b.is_active = TRUE
      LIMIT 1
    `,
    existingValues,
  );

  if (!existingResult.rows.length) {
    return null;
  }

  // ==========================================
  // VALIDASI KATEGORI
  // ==========================================

  if (categoryId !== undefined) {
    await validateIncomeCategory(categoryId);
  }

  // ==========================================
  // SUSUN DATA UPDATE
  // ==========================================

  const updateValues = [id];
  const updates = [];

  function addUpdate(column, value, cast = "") {
    updateValues.push(value);
    updates.push(`${column} = $${updateValues.length}${cast}`);
  }

  if (categoryId !== undefined) {
    addUpdate("category_id", categoryId, "::uuid");
  }

  if (incomeDate !== undefined) {
    addUpdate("income_date", incomeDate, "::date");
  }

  if (description !== undefined) {
    addUpdate("description", description);
  }

  if (amount !== undefined) {
    addUpdate("amount", amount, "::numeric");
  }

  if (paymentMethod !== undefined) {
    addUpdate("payment_method", paymentMethod);
  }

  if (referenceNumber !== undefined) {
    addUpdate("reference_number", referenceNumber);
  }

  if (notes !== undefined) {
    addUpdate("notes", notes);
  }

  if (updates.length === 0) {
    const error = new Error("Tidak ada data yang diperbarui.");
    error.statusCode = 400;
    throw error;
  }

  updates.push("status = 'approved'");
  updates.push("updated_at = NOW()");

  // ==========================================
  // UPDATE DENGAN SCOPE ORGANISASI DAN CABANG
  // ==========================================

  const updateConditions = ["i.id = $1"];

  addFinanceScope(
    updateConditions,
    updateValues,
    { organizationId, branchId },
    "i",
  );

  updateConditions.push(`
    EXISTS (
      SELECT 1
      FROM branches b
      WHERE b.id = i.branch_id
        AND b.is_active = TRUE
    )
  `);

  const updateResult = await pool.query(
    `
      UPDATE income_transactions AS i
      SET ${updates.join(", ")}
      WHERE ${updateConditions.join(" AND ")}
      RETURNING i.*
    `,
    updateValues,
  );

  return updateResult.rows[0] || null;
}
