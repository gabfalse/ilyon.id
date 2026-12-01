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
// FINANCE DASHBOARD
// ==========================================

export async function getFinanceDashboard({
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

  // ------------------------------------------
  // 1. RESOLVE DATE RANGE
  // ------------------------------------------

  const dateResult = await pool.query(
    `
      SELECT
        (NOW() AT TIME ZONE $1)::date AS today,
        DATE_TRUNC(
          'week',
          NOW() AT TIME ZONE $1
        )::date AS week_start,
        DATE_TRUNC(
          'month',
          NOW() AT TIME ZONE $1
        )::date AS month_start,
        DATE_TRUNC(
          'year',
          NOW() AT TIME ZONE $1
        )::date AS year_start
    `,
    [FINANCE_TIMEZONE],
  );

  const {
    today,
    week_start: weekStart,
    month_start: monthStart,
    year_start: yearStart,
  } = dateResult.rows[0];

  let rangeStart = null;
  let rangeEnd = null;

  switch (period) {
    case "today":
      rangeStart = today;
      rangeEnd = today;
      break;

    case "this_week":
      rangeStart = weekStart;
      rangeEnd = await addDays(weekStart, 6);
      break;

    case "this_month":
      rangeStart = monthStart;
      rangeEnd = await addMonths(monthStart, 1);
      rangeEnd = await addDays(rangeEnd, -1);
      break;

    case "last_month":
      rangeEnd = await addDays(monthStart, -1);
      rangeStart = await addMonths(monthStart, -1);
      break;

    case "this_year":
      rangeStart = yearStart;
      rangeEnd = await addDays(await addMonths(yearStart, 12), -1);
      break;

    case "custom":
      rangeStart = startDate;
      rangeEnd = endDate;
      break;

    case "all_time":
      break;
  }

  // ------------------------------------------
  // 2. BUILD FILTERS
  // ------------------------------------------

  const branchFilter = branchId ? "AND branch_id = $1" : "";

  const branchValues = branchId ? [branchId] : [];

  const paymentValues = [...branchValues, FINANCE_TIMEZONE];

  let paymentPeriodFilter = "";

  if (rangeStart && rangeEnd) {
    paymentPeriodFilter = `
      AND paid_at AT TIME ZONE $${paymentValues.length}
        >= $${paymentValues.length + 1}::date
      AND paid_at AT TIME ZONE $${paymentValues.length}
        < ($${paymentValues.length + 2}::date + INTERVAL '1 day')
    `;

    paymentValues.push(rangeStart, rangeEnd);
  }

  const expenseValues = [...branchValues];

  let expensePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    expensePeriodFilter = `
      AND expense_date >= $${expenseValues.length + 1}::date
      AND expense_date <= $${expenseValues.length + 2}::date
    `;

    expenseValues.push(rangeStart, rangeEnd);
  }

  const invoiceValues = [...branchValues];

  let invoicePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    invoicePeriodFilter = `
      AND issue_date >= $${invoiceValues.length + 1}::date
      AND issue_date <= $${invoiceValues.length + 2}::date
    `;

    invoiceValues.push(rangeStart, rangeEnd);
  }

  // ------------------------------------------
  // 3. VERIFIED INCOME
  // ------------------------------------------

  const paymentResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(amount), 0) AS total,
        COUNT(*)::int AS count

      FROM payments

      WHERE status = 'verified'
        ${branchFilter}
        ${paymentPeriodFilter}
    `,
    paymentValues,
  );

  // ------------------------------------------
  // 3B. APPROVED MANUAL INCOME
  // ------------------------------------------

  const manualIncomeValues = [...branchValues];

  let manualIncomePeriodFilter = "";

  if (rangeStart && rangeEnd) {
    manualIncomePeriodFilter = `
      AND income_date >= $${manualIncomeValues.length + 1}::date
      AND income_date <= $${manualIncomeValues.length + 2}::date
    `;

    manualIncomeValues.push(rangeStart, rangeEnd);
  }

  const manualIncomeResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(amount), 0) AS total,
        COUNT(*)::int AS count

      FROM income_transactions

      WHERE status = 'approved'
        ${branchFilter}
        ${manualIncomePeriodFilter}
    `,
    manualIncomeValues,
  );

  // ------------------------------------------
  // 4. APPROVED EXPENSES
  // ------------------------------------------

  const expenseResult = await pool.query(
    `
      SELECT
        COALESCE(SUM(amount), 0) AS total,
        COUNT(*)::int AS count

      FROM expenses

      WHERE status = 'approved'
        ${branchFilter}
        ${expensePeriodFilter}
    `,
    expenseValues,
  );

  // ------------------------------------------
  // 5. ISSUED INVOICES
  // ------------------------------------------

  const invoiceResult = await pool.query(
    `
      SELECT
        COUNT(*)::int AS count,
        COALESCE(SUM(total_amount), 0) AS total

      FROM invoices

      WHERE status NOT IN ('draft', 'cancelled')
        ${branchFilter}
        ${invoicePeriodFilter}
    `,
    invoiceValues,
  );

  // ------------------------------------------
  // 6. CURRENT RECEIVABLES
  // ------------------------------------------

  const receivableValues = [...branchValues, FINANCE_TIMEZONE];

  const receivableResult = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(total_amount - paid_amount),
          0
        ) AS total,

        COALESCE(
          SUM(total_amount - paid_amount) FILTER (
            WHERE due_date < (
              NOW() AT TIME ZONE $${branchId ? 2 : 1}
            )::date
          ),
          0
        ) AS overdue,

        COUNT(*) FILTER (
          WHERE due_date < (
            NOW() AT TIME ZONE $${branchId ? 2 : 1}
          )::date
        )::int AS "overdueCount"

      FROM invoices

      WHERE status IN ('unpaid', 'partial', 'overdue')
        AND total_amount > paid_amount
        ${branchFilter}
    `,
    receivableValues,
  );

  // ------------------------------------------
  // 7. TRENDS
  // ------------------------------------------

  const trendValues = branchId
    ? [branchId, FINANCE_TIMEZONE]
    : [FINANCE_TIMEZONE];

  let trendDateFilter = "";

  if (rangeStart && rangeEnd) {
    trendDateFilter = `
      AND transaction_date >= $${trendValues.length + 1}::date
      AND transaction_date <= $${trendValues.length + 2}::date
    `;

    trendValues.push(rangeStart, rangeEnd);
  }

  const trendResult = await pool.query(
    `
      WITH transactions AS (
        SELECT
          (paid_at AT TIME ZONE $${branchId ? 2 : 1})::date
            AS transaction_date,
          amount AS income,
          0::numeric AS expense

        FROM payments

        WHERE status = 'verified'
          ${branchFilter}

        UNION ALL

        SELECT
          income_date AS transaction_date,
          amount AS income,
          0::numeric AS expense

        FROM income_transactions

        WHERE status = 'approved'
          ${branchFilter.replaceAll(
            "branch_id",
            "income_transactions.branch_id",
          )}

        UNION ALL

        SELECT
          expense_date AS transaction_date,
          0::numeric AS income,
          amount AS expense

        FROM expenses

        WHERE status = 'approved'
          ${branchFilter.replaceAll("branch_id", "expenses.branch_id")}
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
  // 8. RESPONSE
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
// DATE HELPERS
// ==========================================

async function addDays(date, days) {
  const result = await pool.query(
    `
      SELECT ($1::date + $2::int)::date AS date
    `,
    [date, days],
  );

  return result.rows[0].date;
}

async function addMonths(date, months) {
  const result = await pool.query(
    `
      SELECT (
        $1::date + ($2::text || ' months')::interval
      )::date AS date
    `,
    [date, months],
  );

  return result.rows[0].date;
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
  branchId = null,
  categoryId = null,
  status = null,
  startDate = null,
  endDate = null,
  page = 1,
  limit = 10,
} = {}) {
  const values = [];
  const filters = [];

  if (branchId) {
    values.push(branchId);
    filters.push(`i.branch_id = $${values.length}`);
  }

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

  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM income_transactions i
      ${whereClause}
    `,
    values,
  );

  const offset = (page - 1) * limit;

  const dataValues = [...values, limit, offset];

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

export async function getIncomeTransactionById({ id, branchId = null } = {}) {
  const values = [id];

  let branchFilter = "";

  if (branchId) {
    values.push(branchId);
    branchFilter = `AND i.branch_id = $${values.length}`;
  }

  const result = await pool.query(
    `
      SELECT
        i.*,
        c.category_name

      FROM income_transactions i

      LEFT JOIN income_categories c
        ON c.id = i.category_id

      WHERE i.id = $1
        ${branchFilter}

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

async function validateActiveBranch(branchId) {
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
      LIMIT 1
    `,
    [branchId],
  );

  if (!result.rows.length) {
    const error = new Error("Cabang tidak ditemukan atau sudah tidak aktif.");

    error.statusCode = 400;
    throw error;
  }
}

// ==========================================
// CREATE INCOME TRANSACTION
// ==========================================

export async function createIncomeTransaction({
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
  await validateActiveBranch(branchId);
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
  // 1. VALIDASI TRANSAKSI DAN CABANG
  // ==========================================

  const existingValues = [id];
  let existingBranchFilter = "";

  if (branchId) {
    existingValues.push(branchId);
    existingBranchFilter = `AND i.branch_id = $${existingValues.length}`;
  }

  const existingResult = await pool.query(
    `
      SELECT i.id, i.branch_id, i.status
      FROM income_transactions i
      INNER JOIN branches b
        ON b.id = i.branch_id
      WHERE i.id = $1
        ${existingBranchFilter}
        AND b.is_active = TRUE
      LIMIT 1
    `,
    existingValues,
  );

  if (!existingResult.rows.length) {
    return null;
  }

  // ==========================================
  // 2. VALIDASI KATEGORI
  // ==========================================

  if (categoryId !== undefined) {
    await validateIncomeCategory(categoryId);
  }

  // ==========================================
  // 3. SUSUN DATA UPDATE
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

  // Pemasukan manual tetap berstatus approved.
  updates.push("status = 'approved'");
  updates.push("updated_at = NOW()");

  // ==========================================
  // 4. SUSUN FILTER UPDATE
  // ==========================================

  const updateConditions = ["i.id = $1"];

  // Parameter cabang harus ditambahkan ke updateValues
  // secara terpisah dari parameter pemeriksaan awal.
  if (branchId) {
    updateValues.push(branchId);
    updateConditions.push(`i.branch_id = $${updateValues.length}`);
  }

  // Pastikan cabang transaksi masih aktif.
  updateConditions.push(`
    EXISTS (
      SELECT 1
      FROM branches b
      WHERE b.id = i.branch_id
        AND b.is_active = TRUE
    )
  `);

  // ==========================================
  // 5. EKSEKUSI UPDATE
  // ==========================================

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
