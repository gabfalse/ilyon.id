import { useCallback, useEffect, useState } from "react";
import {
  getFinanceDashboard,
  getIncomeCategories,
  getIncomeTransactions,
  createIncomeTransaction,
  updateIncomeTransaction,
} from "../../../Services/FinanceService";

// ==========================================
// CONSTANTS
// ==========================================

const OPERATIONAL_BRANCH_ID = "e0bd84d2-52c3-4f08-ab49-b18ecf2ab848";

const PERIOD_OPTIONS = [
  { value: "today", label: "Hari Ini" },
  { value: "this_week", label: "Minggu Ini" },
  { value: "this_month", label: "Bulan Ini" },
  { value: "last_month", label: "Bulan Lalu" },
  { value: "this_year", label: "Tahun Ini" },
  { value: "all_time", label: "Semua Waktu" },
  { value: "custom", label: "Periode Custom" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "cash", label: "Tunai" },
  { value: "qris", label: "QRIS" },
];

// ==========================================
// HELPERS
// ==========================================

function formatRupiah(value = 0) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatNumber(value = 0) {
  return new Intl.NumberFormat("id-ID").format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function extractArray(response, keys = []) {
  const candidates = [
    response?.data,
    response?.data?.data,
    response?.data?.items,
    response?.data?.rows,
    response?.data?.categories,
    response?.data?.transactions,
    ...keys.map((key) => response?.data?.[key]),
    ...keys.map((key) => response?.[key]),
  ];

  return candidates.find(Array.isArray) || [];
}

function getCategoryName(category) {
  return (
    category?.category_name ||
    category?.name ||
    category?.categoryName ||
    "Tanpa Kategori"
  );
}

function getPaymentMethodLabel(method) {
  return method === "qris" ? "QRIS" : "Tunai";
}

function getTransactionCategory(transaction) {
  return (
    transaction?.category_name ||
    transaction?.category?.category_name ||
    transaction?.category?.name ||
    "Tanpa Kategori"
  );
}

function getErrorMessage(error, fallback) {
  return error?.message || fallback;
}

// ==========================================
// COMPONENTS
// ==========================================

function StatCard({ title, value, description, icon, color }) {
  return (
    <div className="rounded-2xl border border-[#E9ECEF] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#87919D]">{title}</p>
          <h2 className="mt-3 text-xl font-bold text-[#35485E]">{value}</h2>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${color}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-3 text-xs text-[#87919D]">{description}</p>
    </div>
  );
}

function TrendBars({ trends = [] }) {
  if (!trends.length) {
    return (
      <div className="flex min-h-48 items-center justify-center text-sm text-[#87919D]">
        Belum ada data transaksi pada periode ini.
      </div>
    );
  }

  const maxValue = Math.max(
    1,
    ...trends.map((item) =>
      Math.max(Number(item.income) || 0, Number(item.expense) || 0),
    ),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-4 text-xs text-[#87919D]">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#70B8AE]" />
          Pendapatan
        </span>

        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F2BD4B]" />
          Pengeluaran
        </span>
      </div>

      {trends.map((item, index) => {
        const income = Number(item.income) || 0;
        const expense = Number(item.expense) || 0;

        return (
          <div key={item.date || index}>
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
              <span className="text-[#87919D]">{formatDate(item.date)}</span>

              <span className="font-semibold text-[#35485E]">
                {formatRupiah(income)}
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-[#F1F3F5]">
              <div
                className="h-full rounded-full bg-[#70B8AE]"
                style={{ width: `${(income / maxValue) * 100}%` }}
              />
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F1F3F5]">
              <div
                className="h-full rounded-full bg-[#F2BD4B]"
                style={{ width: `${(expense / maxValue) * 100}%` }}
              />
            </div>

            <p className="mt-1 text-right text-[11px] text-[#A0A8B2]">
              Pengeluaran: {formatRupiah(expense)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// INCOME FORM
// ==========================================

const INITIAL_INCOME_FORM = {
  categoryId: "",
  incomeDate: getTodayDate(),
  description: "",
  amount: "",
  paymentMethod: "cash",
  referenceNumber: "",
  notes: "",
};

function IncomeFormModal({
  open,
  onClose,
  onSubmit,
  categories,
  editingIncome,
  submitting,
}) {
  const [form, setForm] = useState(INITIAL_INCOME_FORM);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;

    if (editingIncome) {
      setForm({
        categoryId: editingIncome.category_id || "",
        incomeDate: String(editingIncome.income_date || getTodayDate()).slice(
          0,
          10,
        ),
        description: editingIncome.description || "",
        amount: String(editingIncome.amount || ""),
        paymentMethod: editingIncome.payment_method || "cash",
        referenceNumber: editingIncome.reference_number || "",
        notes: editingIncome.notes || "",
      });
    } else {
      setForm({
        ...INITIAL_INCOME_FORM,
        incomeDate: getTodayDate(),
      });
    }

    setFormError("");
  }, [open, editingIncome]);

  if (!open) return null;

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!form.incomeDate) {
      setFormError("Tanggal pemasukan wajib diisi.");
      return;
    }

    if (!form.description.trim()) {
      setFormError("Deskripsi pemasukan wajib diisi.");
      return;
    }

    if (form.description.trim().length < 3) {
      setFormError("Deskripsi minimal 3 karakter.");
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setFormError("Nominal pemasukan harus lebih dari 0.");
      return;
    }

    const payload = {
      categoryId: form.categoryId || null,
      incomeDate: form.incomeDate,
      description: form.description.trim(),
      amount: Number(form.amount),
      paymentMethod: form.paymentMethod,
      referenceNumber: form.referenceNumber.trim() || null,
      notes: form.notes.trim() || null,
    };

    try {
      await onSubmit(payload);
    } catch (error) {
      setFormError(getErrorMessage(error, "Gagal menyimpan pemasukan."));
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E9ECEF] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[#35485E]">
              {editingIncome ? "Edit Pemasukan" : "Tambah Pemasukan"}
            </h2>

            <p className="mt-1 text-xs text-[#87919D]">
              Pemasukan manual langsung disetujui setelah disimpan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg px-3 py-2 text-xl text-[#87919D] hover:bg-[#F5F7F7] disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Tanggal Pemasukan
              <span className="text-red-500"> *</span>
            </label>

            <input
              type="date"
              name="incomeDate"
              value={form.incomeDate}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Kategori Pemasukan
            </label>

            <select
              name="categoryId"
              value={form.categoryId}
              onChange={handleChange}
              className="w-full rounded-xl border border-[#E1E6E9] bg-white px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            >
              <option value="">Tanpa kategori</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {getCategoryName(category)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Deskripsi
              <span className="text-red-500"> *</span>
            </label>

            <input
              type="text"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Contoh: Penjualan buku modul"
              maxLength={1000}
              required
              className="w-full rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Nominal Pemasukan
              <span className="text-red-500"> *</span>
            </label>

            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              placeholder="Contoh: 150000"
              min="1"
              step="0.01"
              required
              className="w-full rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Metode Pembayaran
              <span className="text-red-500"> *</span>
            </label>

            <select
              name="paymentMethod"
              value={form.paymentMethod}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-[#E1E6E9] bg-white px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            >
              {PAYMENT_METHOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Nomor Referensi
              <span className="ml-1 font-normal text-[#A0A8B2]">
                (Opsional)
              </span>
            </label>

            <input
              type="text"
              name="referenceNumber"
              value={form.referenceNumber}
              onChange={handleChange}
              placeholder="Nomor referensi transaksi"
              maxLength={100}
              className="w-full rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Catatan
              <span className="ml-1 font-normal text-[#A0A8B2]">
                (Opsional)
              </span>
            </label>

            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              maxLength={1000}
              placeholder="Catatan tambahan..."
              className="w-full resize-y rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#E1E6E9] px-5 py-3 text-sm font-semibold text-[#35485E] hover:bg-[#F8FAFA] disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#529F93] px-5 py-3 text-sm font-semibold text-white hover:bg-[#438B80] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Menyimpan..."
                : editingIncome
                  ? "Simpan Perubahan"
                  : "Simpan Pemasukan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// MANUAL INCOME TABLE
// ==========================================

function IncomeTransactions({ transactions, loading, error, onEdit }) {
  return (
    <section className="rounded-2xl border border-[#E9ECEF] bg-white">
      <div className="border-b border-[#E9ECEF] p-5">
        <h2 className="font-bold text-[#35485E]">Pemasukan Manual</h2>

        <p className="mt-1 text-sm text-[#87919D]">
          Daftar transaksi pemasukan yang dicatat secara manual.
        </p>
      </div>

      {error && (
        <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#87919D]">
          Memuat transaksi pemasukan...
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-semibold text-[#35485E]">
            Belum ada pemasukan manual.
          </p>

          <p className="mt-1 text-xs text-[#87919D]">
            Transaksi yang dicatat akan ditampilkan di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#F8FAFA] text-xs text-[#87919D]">
              <tr>
                <th className="px-5 py-4 font-semibold">Tanggal</th>
                <th className="px-5 py-4 font-semibold">Deskripsi</th>
                <th className="px-5 py-4 font-semibold">Kategori</th>
                <th className="px-5 py-4 font-semibold">Metode</th>
                <th className="px-5 py-4 text-right font-semibold">Nominal</th>
                <th className="px-5 py-4 text-center font-semibold">Status</th>
                <th className="px-5 py-4 text-center font-semibold">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F0F2F3]">
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-[#FCFDFC]">
                  <td className="whitespace-nowrap px-5 py-4 text-[#647180]">
                    {formatDate(transaction.income_date)}
                  </td>

                  <td className="max-w-xs px-5 py-4">
                    <p className="font-semibold text-[#35485E]">
                      {transaction.description}
                    </p>

                    {transaction.reference_number && (
                      <p className="mt-1 text-xs text-[#A0A8B2]">
                        Ref: {transaction.reference_number}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4 text-[#647180]">
                    {getTransactionCategory(transaction)}
                  </td>

                  <td className="px-5 py-4 text-[#647180]">
                    {getPaymentMethodLabel(transaction.payment_method)}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-[#35485E]">
                    {formatRupiah(transaction.amount)}
                  </td>

                  <td className="px-5 py-4 text-center">
                    <span className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                      Disetujui
                    </span>
                  </td>

                  <td className="px-5 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => onEdit(transaction)}
                      className="rounded-lg border border-[#E1E6E9] px-3 py-2 text-xs font-semibold text-[#529F93] hover:bg-[#F0F8F6]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function FinanceDashboard() {
  // DASHBOARD
  const [period, setPeriod] = useState("this_month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // MANUAL INCOME
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [incomeTransactions, setIncomeTransactions] = useState([]);
  const [incomeLoading, setIncomeLoading] = useState(false);
  const [incomeError, setIncomeError] = useState("");

  // FORM
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [submittingIncome, setSubmittingIncome] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // ==========================================
  // LOAD DASHBOARD
  // ==========================================

  const loadDashboard = useCallback(async () => {
    if (period === "custom" && (!startDate || !endDate)) {
      setData(null);
      setLoading(false);
      return;
    }

    if (period === "custom" && startDate > endDate) {
      setError("Tanggal awal tidak boleh melebihi tanggal akhir.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = { period };

      if (period === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
      }

      const response = await getFinanceDashboard(params);
      setData(response.data);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat dashboard keuangan."));
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate]);

  // ==========================================
  // LOAD INCOME CATEGORIES
  // ==========================================

  const loadIncomeCategories = useCallback(async () => {
    try {
      const response = await getIncomeCategories();

      setIncomeCategories(extractArray(response, ["categories"]));
    } catch (err) {
      setIncomeError(getErrorMessage(err, "Gagal memuat kategori pemasukan."));
    }
  }, []);

  // ==========================================
  // LOAD INCOME TRANSACTIONS
  // ==========================================

  const loadIncomeTransactions = useCallback(async () => {
    setIncomeLoading(true);
    setIncomeError("");

    try {
      const response = await getIncomeTransactions({
        status: "approved",
        page: 1,
        limit: 10,
      });

      setIncomeTransactions(extractArray(response, ["transactions", "items"]));
    } catch (err) {
      setIncomeError(getErrorMessage(err, "Gagal memuat transaksi pemasukan."));
    } finally {
      setIncomeLoading(false);
    }
  }, []);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadIncomeCategories();
    loadIncomeTransactions();
  }, [loadIncomeCategories, loadIncomeTransactions]);

  // ==========================================
  // CREATE / UPDATE INCOME
  // ==========================================

  async function handleSaveIncome(payload) {
    setSubmittingIncome(true);
    setSuccessMessage("");

    try {
      if (editingIncome) {
        await updateIncomeTransaction(editingIncome.id, payload);
        setSuccessMessage("Pemasukan berhasil diperbarui.");
      } else {
        await createIncomeTransaction({
          ...payload,
          branchId: OPERATIONAL_BRANCH_ID,
        });

        setSuccessMessage("Pemasukan berhasil dicatat dan disetujui.");
      }

      setShowIncomeForm(false);
      setEditingIncome(null);

      await Promise.all([loadDashboard(), loadIncomeTransactions()]);
    } catch (err) {
      throw err;
    } finally {
      setSubmittingIncome(false);
    }
  }

  // ==========================================
  // OPEN FORM
  // ==========================================

  function handleAddIncome() {
    setEditingIncome(null);
    setShowIncomeForm(true);
    setSuccessMessage("");
  }

  function handleEditIncome(transaction) {
    setEditingIncome(transaction);
    setShowIncomeForm(true);
    setSuccessMessage("");
  }

  function handleCloseIncomeForm() {
    if (submittingIncome) return;

    setShowIncomeForm(false);
    setEditingIncome(null);
  }

  // ==========================================
  // DASHBOARD DATA
  // ==========================================

  const income = data?.income || {};
  const expenses = data?.expenses || {};
  const invoices = data?.invoices || {};
  const receivables = data?.receivables || {};
  const trends = data?.trends || [];

  const netIncome = Number(income.total || 0) - Number(expenses.total || 0);

  const stats = [
    {
      title: "Pendapatan",
      value: formatRupiah(income.total),
      description: `${formatNumber(income.transactionCount)} transaksi tercatat`,
      icon: "💰",
      color: "bg-teal-50 text-teal-600",
    },
    {
      title: "Pengeluaran",
      value: formatRupiah(expenses.total),
      description: `${formatNumber(expenses.transactionCount)} pengeluaran disetujui`,
      icon: "💸",
      color: "bg-yellow-50 text-yellow-600",
    },
    {
      title: "Saldo Bersih",
      value: formatRupiah(netIncome),
      description: "Pendapatan dikurangi pengeluaran",
      icon: "📊",
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total Piutang",
      value: formatRupiah(receivables.total),
      description: "Sisa tagihan yang belum dibayar",
      icon: "📋",
      color: "bg-purple-50 text-purple-600",
    },
    {
      title: "Piutang Terlambat",
      value: formatRupiah(receivables.overdue),
      description: `${formatNumber(receivables.overdueCount)} invoice terlambat`,
      icon: "⏰",
      color: "bg-red-50 text-red-600",
    },
    {
      title: "Invoice Diterbitkan",
      value: formatNumber(invoices.count),
      description: `Nilai invoice ${formatRupiah(invoices.total)}`,
      icon: "🧾",
      color: "bg-indigo-50 text-indigo-600",
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-sm font-medium text-[#70B8AE]">Ilyon Academy</p>

          <h1 className="mt-1 text-2xl font-bold text-[#35485E]">
            Dashboard Keuangan
          </h1>

          <p className="mt-2 text-sm text-[#87919D]">
            Pantau pendapatan, pengeluaran, dan piutang Ilyon Academy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="rounded-xl border border-[#E9ECEF] bg-white px-4 py-2.5 text-sm font-semibold text-[#35485E] hover:bg-[#F8FAFA] disabled:opacity-50"
          >
            {loading ? "Memuat..." : "↻ Refresh"}
          </button>

          <button
            type="button"
            onClick={handleAddIncome}
            className="rounded-xl bg-[#529F93] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#438B80]"
          >
            + Tambah Pemasukan
          </button>
        </div>
      </div>

      {/* SUCCESS */}
      {successMessage && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-700">
          {successMessage}
        </div>
      )}

      {/* FILTER */}
      <section className="rounded-2xl border border-[#E9ECEF] bg-white p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <div className="w-full md:max-w-xs">
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Periode Laporan
            </label>

            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="w-full rounded-xl border border-[#E1E6E9] bg-white px-4 py-3 text-sm text-[#35485E] outline-none focus:border-[#70B8AE]"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {period === "custom" && (
            <>
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#35485E]">
                  Tanggal Awal
                </label>

                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#35485E]">
                  Tanggal Akhir
                </label>

                <input
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="rounded-xl border border-[#E1E6E9] px-4 py-3 text-sm outline-none focus:border-[#70B8AE]"
                />
              </div>

              <button
                type="button"
                onClick={loadDashboard}
                disabled={!startDate || !endDate || loading}
                className="rounded-xl bg-[#529F93] px-5 py-3 text-sm font-semibold text-white hover:bg-[#438B80] disabled:opacity-50"
              >
                Terapkan
              </button>
            </>
          )}
        </div>

        {data?.period && (
          <p className="mt-3 text-xs text-[#87919D]">
            Periode: {formatDate(data.period.startDate)} –{" "}
            {formatDate(data.period.endDate)}
            {" · "}
            Zona waktu: {data.period.timezone}
          </p>
        )}
      </section>

      {/* DASHBOARD ERROR */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <section>
        <h2 className="mb-4 font-bold text-[#35485E]">Ringkasan Keuangan</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((item) => (
            <StatCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      {/* TREND */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-[#E9ECEF] bg-white p-6 xl:col-span-2">
          <h2 className="font-bold text-[#35485E]">
            Tren Pendapatan dan Pengeluaran
          </h2>

          <p className="mt-1 text-sm text-[#87919D]">
            Perbandingan transaksi berdasarkan periode laporan.
          </p>

          <div className="mt-6">
            {loading ? (
              <p className="py-12 text-center text-sm text-[#87919D]">
                Memuat grafik...
              </p>
            ) : (
              <TrendBars trends={trends} />
            )}
          </div>
        </section>

        {/* RECEIVABLES */}
        <section className="rounded-2xl border border-[#E9ECEF] bg-white p-6">
          <h2 className="font-bold text-[#35485E]">Ringkasan Piutang</h2>

          <p className="mt-1 text-sm text-[#87919D]">
            Posisi tagihan yang belum lunas saat ini.
          </p>

          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-[#F7FAF9] p-4">
              <p className="text-xs text-[#87919D]">Total Piutang</p>

              <p className="mt-1 text-lg font-bold text-[#35485E]">
                {formatRupiah(receivables.total)}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-4">
              <p className="text-xs text-red-500">Piutang Terlambat</p>

              <p className="mt-1 text-lg font-bold text-red-600">
                {formatRupiah(receivables.overdue)}
              </p>

              <p className="mt-1 text-xs text-red-500">
                {formatNumber(receivables.overdueCount)} invoice
              </p>
            </div>

            <p className="text-xs leading-relaxed text-[#87919D]">
              Piutang menunjukkan sisa tagihan saat ini, bukan pendapatan yang
              diterima pada periode laporan.
            </p>
          </div>
        </section>
      </div>

      {/* MANUAL INCOME */}
      <IncomeTransactions
        transactions={incomeTransactions}
        loading={incomeLoading}
        error={incomeError}
        onEdit={handleEditIncome}
      />

      {/* INCOME FORM */}
      <IncomeFormModal
        open={showIncomeForm}
        onClose={handleCloseIncomeForm}
        onSubmit={handleSaveIncome}
        categories={incomeCategories}
        editingIncome={editingIncome}
        submitting={submittingIncome}
      />
    </div>
  );
}
