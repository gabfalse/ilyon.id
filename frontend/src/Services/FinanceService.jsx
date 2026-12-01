import { apiRequest } from "./Api";

// ==========================================
// FINANCE DASHBOARD
// ==========================================

export async function getFinanceDashboard(params = {}) {
  const query = new URLSearchParams();

  const allowedParams = ["period", "startDate", "endDate"];

  allowedParams.forEach((key) => {
    const value = params[key];

    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });

  const queryString = query.toString();

  const endpoint = queryString
    ? `/api/finance/dashboard?${queryString}`
    : "/api/finance/dashboard";

  return apiRequest(endpoint);
}

// ==========================================
// INCOME TRANSACTIONS
// ==========================================

export async function getIncomeTransactions(params = {}) {
  const query = new URLSearchParams();

  const allowedParams = [
    "categoryId",
    "status",
    "startDate",
    "endDate",
    "page",
    "limit",
  ];

  allowedParams.forEach((key) => {
    const value = params[key];

    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });

  const queryString = query.toString();

  const endpoint = queryString
    ? `/api/finance/incomes?${queryString}`
    : "/api/finance/incomes";

  return apiRequest(endpoint);
}

export async function getIncomeTransactionById(id) {
  return apiRequest(`/api/finance/incomes/${id}`);
}

export async function createIncomeTransaction(data) {
  return apiRequest("/api/finance/incomes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateIncomeTransaction(id, data) {
  return apiRequest(`/api/finance/incomes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// ==========================================
// INCOME CATEGORIES
// ==========================================

export async function getIncomeCategories() {
  return apiRequest("/api/finance/income-categories");
}
