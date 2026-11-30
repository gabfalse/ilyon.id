import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../Contexts/AuthContext";
import {
  getSopCategories,
  createSopCategory,
  updateSopCategory,
} from "../../../Services/SopService";

const EMPTY_FORM = {
  categoryCode: "",
  categoryName: "",
  description: "",
  sortOrder: 0,
};

const inputClass =
  "w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20";

export default function SopCategoryManagement() {
  const { user } = useAuth();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const isSuperAdmin = roles.some((role) => {
    const roleCode = typeof role === "string" ? role : role?.roleCode;
    return roleCode === "super_admin";
  });

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getSopCategories();
      setCategories(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data kategori SOP.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function openCreateModal() {
    setEditingCategory(null);
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setShowModal(true);
  }

  function openEditModal(category) {
    setEditingCategory(category);
    setForm({
      categoryCode: category.categoryCode || "",
      categoryName: category.categoryName || "",
      description: category.description || "",
      sortOrder: category.sortOrder ?? 0,
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingCategory(null);
    setForm(EMPTY_FORM);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "sortOrder" ? Number(value) : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.categoryCode.trim() || !form.categoryName.trim()) {
      setError("Kode dan nama kategori wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        categoryCode: form.categoryCode.trim(),
        categoryName: form.categoryName.trim(),
        description: form.description.trim(),
        sortOrder: Number(form.sortOrder) || 0,
      };

      if (editingCategory) {
        await updateSopCategory(editingCategory.id, payload);
        setSuccess("Kategori SOP berhasil diperbarui.");
      } else {
        await createSopCategory(payload);
        setSuccess("Kategori SOP berhasil ditambahkan.");
      }

      setShowModal(false);
      setEditingCategory(null);
      setForm(EMPTY_FORM);

      await loadCategories();
    } catch (err) {
      setError(err.message || "Gagal menyimpan kategori SOP.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(category) {
    const nextStatus = !category.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Aktifkan kategori "${category.categoryName}"?`
        : `Nonaktifkan kategori "${category.categoryName}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await updateSopCategory(category.id, {
        isActive: nextStatus,
      });

      setSuccess(
        nextStatus
          ? "Kategori berhasil diaktifkan."
          : "Kategori berhasil dinonaktifkan.",
      );

      await loadCategories();
    } catch (err) {
      setError(err.message || "Gagal mengubah status kategori.");
    }
  }

  if (!isSuperAdmin) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <h2 className="font-semibold text-red-700">Akses Tidak Tersedia</h2>
        <p className="mt-2 text-sm text-red-600">
          Halaman ini hanya dapat diakses oleh Super Admin.
        </p>
      </div>
    );
  }

  const activeCount = categories.filter((category) => category.isActive).length;

  const inactiveCount = categories.length - activeCount;

  const documentCount = categories.reduce(
    (total, category) => total + (Number(category.documentCount) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#529F93]">
            PENGATURAN SISTEM
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#35485E]">
            Manajemen Kategori SOP
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Kelola kategori untuk mengelompokkan dokumen SOP Ilyon Academy.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-[#529F93] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#438D82]"
        >
          + Tambah Kategori
        </button>
      </div>

      {/* ALERT */}
      {error && !showModal && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && !showModal && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Kategori</p>
          <p className="mt-2 text-3xl font-bold text-[#35485E]">
            {categories.length}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Kategori Aktif</p>
          <p className="mt-2 text-3xl font-bold text-[#529F93]">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Dokumen dalam Kategori</p>
          <p className="mt-2 text-3xl font-bold text-[#35485E]">
            {documentCount}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {inactiveCount} kategori nonaktif
          </p>
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#35485E]">Daftar Kategori</h2>
            <p className="mt-1 text-xs text-gray-500">
              Kategori aktif maupun nonaktif ditampilkan di sini.
            </p>
          </div>

          <button
            type="button"
            onClick={loadCategories}
            disabled={loading}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            ↻ Muat Ulang
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Memuat kategori SOP...
          </div>
        ) : categories.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-[#35485E]">Belum ada kategori SOP</p>
            <p className="mt-2 text-sm text-gray-500">
              Tambahkan kategori pertama untuk mulai mengelompokkan dokumen.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#FCFAF5] text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4">Urutan</th>
                  <th className="px-5 py-4">Kode</th>
                  <th className="px-5 py-4">Nama Kategori</th>
                  <th className="px-5 py-4">Dokumen</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {categories.map((category) => (
                  <tr
                    key={category.id}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4 text-gray-600">
                      {category.sortOrder}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold text-[#35485E]">
                        {category.categoryCode}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#35485E]">
                        {category.categoryName}
                      </p>
                      {category.description && (
                        <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                          {category.description}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {Number(category.documentCount) || 0} dokumen
                    </td>

                    <td className="px-5 py-4">
                      {category.isActive ? (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          Aktif
                        </span>
                      ) : (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-500">
                          Nonaktif
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#35485E] transition hover:bg-gray-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(category)}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            category.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-green-50 text-green-700 hover:bg-green-100"
                          }`}
                        >
                          {category.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#35485E]">
                  {editingCategory
                    ? "Edit Kategori SOP"
                    : "Tambah Kategori SOP"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Lengkapi informasi kategori berikut.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg px-2 py-1 text-xl text-gray-400 hover:bg-gray-100"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#35485E]">
                  Kode Kategori *
                </label>
                <input
                  name="categoryCode"
                  value={form.categoryCode}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Contoh: AKADEMIK"
                  maxLength={50}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#35485E]">
                  Nama Kategori *
                </label>
                <input
                  name="categoryName"
                  value={form.categoryName}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Contoh: SOP Akademik"
                  maxLength={150}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#35485E]">
                  Deskripsi
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className={inputClass}
                  rows={3}
                  placeholder="Penjelasan singkat kategori..."
                  maxLength={1000}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#35485E]">
                  Urutan Tampilan
                </label>
                <input
                  type="number"
                  name="sortOrder"
                  value={form.sortOrder}
                  onChange={handleChange}
                  className={inputClass}
                  min={0}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#438D82] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingCategory
                      ? "Simpan Perubahan"
                      : "Tambah Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
