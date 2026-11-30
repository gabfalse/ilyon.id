import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getSopCategories,
  getSopManagement,
  createSop,
} from "../../../Services/SopService";

import { useAuth } from "../../../Contexts/AuthContext";

const initialForm = {
  categoryId: "",
  sopCode: "",
  sopName: "",
  documentType: "sop",
  description: "",
};

const DOCUMENT_TYPES = [
  { value: "sop", label: "SOP" },
  { value: "form", label: "Formulir" },
  { value: "template", label: "Template" },
  { value: "reference", label: "Referensi" },
  { value: "policy", label: "Kebijakan" },
];

const STATUS_LABELS = {
  draft: "Draft",
  published: "Dipublikasikan",
  archived: "Diarsipkan",
};

export default function SopManagement() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isSuperAdmin = (user?.roles ?? []).some(
    (role) => role.roleCode === "super_admin" && role.isActive !== false,
  );

  const [sops, setSops] = useState([]);
  const [categories, setCategories] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);

  // ==========================================
  // LOAD DATA SOP
  // ==========================================

  async function loadSops(page = 1) {
    try {
      setLoading(true);
      setError("");

      const result = await getSopManagement({
        search,
        categoryId,
        status,
        page,
        limit: 10,
      });

      setSops(result.data || []);

      setPagination(
        result.pagination || {
          page: 1,
          totalPages: 1,
          total: 0,
        },
      );
    } catch (err) {
      setError(err.message || "Gagal mengambil daftar SOP.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // LOAD KATEGORI
  // ==========================================

  async function loadCategories() {
    try {
      const result = await getSopCategories();
      setCategories(result.data || []);
    } catch (err) {
      setError(err.message || "Gagal mengambil kategori SOP.");
    }
  }

  useEffect(() => {
    loadSops(1);
  }, [search, categoryId, status]);

  useEffect(() => {
    loadCategories();
  }, []);

  // ==========================================
  // FORM SOP
  // ==========================================

  function openCreateModal() {
    setForm({
      ...initialForm,
      categoryId: categories[0]?.id || "",
    });

    setError("");
    setModalOpen(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        categoryId: form.categoryId,
        sopCode: form.sopCode.trim().toUpperCase(),
        sopName: form.sopName.trim(),
        documentType: form.documentType,
        description: form.description.trim() || null,
      };

      await createSop(payload);

      setModalOpen(false);
      setForm(initialForm);

      setSuccess("Dokumen SOP berhasil dibuat.");

      await loadSops(1);
    } catch (err) {
      setError(err.message || "Gagal membuat dokumen SOP.");
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // HELPERS
  // ==========================================

  const inputClass =
    "w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20";

  function getStatusClass(documentStatus) {
    if (documentStatus === "published") {
      return "bg-green-50 text-green-700";
    }

    if (documentStatus === "archived") {
      return "bg-gray-100 text-gray-600";
    }

    return "bg-yellow-50 text-yellow-700";
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#35485E]">SOP Management</h1>

          <p className="mt-1 text-sm text-gray-500">
            Kelola dokumen, kategori, revisi, dan publikasi SOP Ilyon Academy.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            disabled={categories.length === 0}
            className="rounded-xl bg-[#529F93] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#438C81] disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Tambah Dokumen
          </button>
        )}
      </div>

      {/* NOTIFIKASI */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* STATISTIK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5">
          <p className="text-sm text-gray-500">Total Dokumen</p>
          <p className="mt-2 text-2xl font-bold text-[#35485E]">
            {pagination.total}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5">
          <p className="text-sm text-gray-500">Kategori Aktif</p>
          <p className="mt-2 text-2xl font-bold text-[#529F93]">
            {categories.filter((category) => category.isActive).length}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5">
          <p className="text-sm text-gray-500">Dokumen Ditampilkan</p>
          <p className="mt-2 text-2xl font-bold text-[#35485E]">
            {sops.length}
          </p>
        </div>
      </div>

      {/* FILTER */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode atau nama dokumen..."
            className={inputClass}
          />

          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className={inputClass}
          >
            <option value="">Semua Kategori</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.categoryName}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={inputClass}
          >
            <option value="">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="published">Dipublikasikan</option>
            <option value="archived">Diarsipkan</option>
          </select>
        </div>
      </div>

      {/* TABEL SOP */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-bold text-[#35485E]">Daftar Dokumen SOP</h2>

          <p className="mt-1 text-xs text-gray-400">
            Daftar seluruh dokumen yang dikelola oleh Admin Pusat.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4">Dokumen</th>
                <th className="px-5 py-4">Kategori</th>
                <th className="px-5 py-4">Jenis</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    Memuat daftar dokumen SOP...
                  </td>
                </tr>
              ) : sops.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    Belum ada dokumen SOP.
                  </td>
                </tr>
              ) : (
                sops.map((sop) => (
                  <tr key={sop.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#35485E]">
                        {sop.sopName}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {sop.sopCode}
                      </p>
                    </td>

                    <td className="px-5 py-4">{sop.categoryName || "-"}</td>

                    <td className="px-5 py-4">
                      {DOCUMENT_TYPES.find(
                        (type) => type.value === sop.documentType,
                      )?.label ||
                        sop.documentType ||
                        "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(sop.status)}`}
                      >
                        {STATUS_LABELS[sop.status] || sop.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/admin/sop-management/${sop.id}`)
                        }
                        className="rounded-lg border border-[#70B8AE] px-3 py-2 text-xs font-semibold text-[#529F93] transition hover:bg-[#EAF5F3]"
                      >
                        Detail SOP
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-gray-500">
            Total {pagination.total} dokumen
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => loadSops(pagination.page - 1)}
              className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
            >
              Sebelumnya
            </button>

            <span className="text-xs text-gray-500">
              {pagination.page} / {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => loadSops(pagination.page + 1)}
              className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH DOKUMEN */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#35485E]">
                  Tambah Dokumen SOP
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Buat identitas dokumen terlebih dahulu.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block space-y-1 text-sm">
                <span className="font-semibold">Kategori *</span>

                <select
                  name="categoryId"
                  value={form.categoryId}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  <option value="">Pilih kategori</option>

                  {categories
                    .filter((category) => category.isActive)
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.categoryName}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-semibold">Kode Dokumen *</span>

                <input
                  name="sopCode"
                  value={form.sopCode}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={50}
                  placeholder="Contoh: SOP-HR-001"
                  className={inputClass}
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-semibold">Nama Dokumen *</span>

                <input
                  name="sopName"
                  value={form.sopName}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={200}
                  placeholder="Nama dokumen"
                  className={inputClass}
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-semibold">Jenis Dokumen *</span>

                <select
                  name="documentType"
                  value={form.documentType}
                  onChange={handleChange}
                  required
                  className={inputClass}
                >
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-sm">
                <span className="font-semibold">Deskripsi</span>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  maxLength={1000}
                  placeholder="Keterangan singkat dokumen..."
                  className={inputClass}
                />
              </label>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !categories.some(
                      (category) =>
                        category.id === form.categoryId && category.isActive,
                    )
                  }
                  className="rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Buat Dokumen"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
