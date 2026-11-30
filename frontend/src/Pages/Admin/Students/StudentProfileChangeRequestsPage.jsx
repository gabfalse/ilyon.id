import { useEffect, useMemo, useState } from "react";

import {
  getAdminStudentProfileChangeRequests,
  approveStudentProfileChangeRequest,
  rejectStudentProfileChangeRequest,
} from "../../../Services/EditStudentService";

// ==========================================
// CONSTANTS
// ==========================================

const STATUS_OPTIONS = [
  { value: "pending", label: "Menunggu" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

const STATUS_STYLES = {
  pending: "bg-yellow-50 text-yellow-700",
  approved: "bg-green-50 text-green-700",
  rejected: "bg-red-50 text-red-600",
};

const FIELD_LABELS = {
  full_name: "Nama Lengkap",
  nickname: "Nama Panggilan",
  gender: "Jenis Kelamin",
  birth_date: "Tanggal Lahir",
  school_name: "Nama Sekolah",
  school_grade: "Kelas Sekolah",
  school_dismissal_time: "Jam Pulang Sekolah",
  address: "Alamat",
  city: "Kota",
  province: "Provinsi",
  student_phone: "Nomor Telepon Siswa",
  parent_phone: "Nomor Telepon Orang Tua",
};

const GENDER_LABELS = {
  male: "Laki-laki",
  female: "Perempuan",
  other: "Lainnya",
  unspecified: "Belum ditentukan",
};

const PAGE_SIZE = 10;

// ==========================================
// HELPERS
// ==========================================

function formatStatus(status) {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label || status;
}

function formatValue(field, value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (field === "gender") {
    return GENDER_LABELS[value] || value;
  }

  if (field === "birth_date") {
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  if (field === "school_dismissal_time") {
    return String(value).slice(0, 5);
  }

  return String(value);
}

function formatDateTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getRequestId(request) {
  return request.id || request.requestId;
}

// ==========================================
// COMPONENT
// ==========================================

export default function StudentProfileChangeRequestsPage() {
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [rejectNotes, setRejectNotes] = useState("");
  const [rejectMode, setRejectMode] = useState(false);

  const [page, setPage] = useState(1);

  // ==========================================
  // LOAD DATA
  // ==========================================

  async function loadRequests() {
    try {
      setLoading(true);
      setError("");

      const result = await getAdminStudentProfileChangeRequests();

      setRequests(Array.isArray(result) ? result : result?.data || []);
    } catch (err) {
      setError(
        err.message || "Gagal mengambil pengajuan perubahan profil siswa.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  // ==========================================
  // FILTER DATA
  // ==========================================

  const filteredRequests = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return requests.filter((request) => {
      const statusMatch = !statusFilter || request.status === statusFilter;

      const studentName = (
        request.studentName ||
        request.studentFullName ||
        request.fullName ||
        ""
      ).toLowerCase();

      const studentCode = (request.studentCode || "").toLowerCase();

      const requesterName = (
        request.requesterName ||
        request.parentName ||
        ""
      ).toLowerCase();

      const searchMatch =
        !keyword ||
        studentName.includes(keyword) ||
        studentCode.includes(keyword) ||
        requesterName.includes(keyword);

      return statusMatch && searchMatch;
    });
  }, [requests, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE),
  );

  const paginatedRequests = filteredRequests.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  // ==========================================
  // STATISTICS
  // ==========================================

  const pendingCount = requests.filter(
    (item) => item.status === "pending",
  ).length;

  const approvedCount = requests.filter(
    (item) => item.status === "approved",
  ).length;

  const rejectedCount = requests.filter(
    (item) => item.status === "rejected",
  ).length;

  // ==========================================
  // DETAIL
  // ==========================================

  function openDetail(request) {
    setSelectedRequest(request);
    setDetailOpen(true);
    setRejectMode(false);
    setRejectNotes("");
    setError("");
    setSuccess("");
  }

  function closeDetail() {
    if (processing) return;

    setDetailOpen(false);
    setSelectedRequest(null);
    setRejectMode(false);
    setRejectNotes("");
  }

  // ==========================================
  // APPROVE
  // ==========================================

  async function handleApprove() {
    if (!selectedRequest) return;

    const requestId = getRequestId(selectedRequest);

    if (!requestId) {
      setError("ID pengajuan tidak ditemukan.");
      return;
    }

    if (!window.confirm("Setujui pengajuan perubahan profil siswa ini?")) {
      return;
    }

    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      await approveStudentProfileChangeRequest(requestId);

      setSuccess("Pengajuan berhasil disetujui.");
      setDetailOpen(false);
      setSelectedRequest(null);

      await loadRequests();
    } catch (err) {
      setError(err.message || "Gagal menyetujui pengajuan.");
    } finally {
      setProcessing(false);
    }
  }

  // ==========================================
  // REJECT
  // ==========================================

  async function handleReject(event) {
    event.preventDefault();

    if (!selectedRequest) return;

    const requestId = getRequestId(selectedRequest);

    if (!requestId) {
      setError("ID pengajuan tidak ditemukan.");
      return;
    }

    const notes = rejectNotes.trim();

    if (!notes) {
      setError("Catatan penolakan wajib diisi.");
      return;
    }

    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      await rejectStudentProfileChangeRequest(requestId, notes);

      setSuccess("Pengajuan berhasil ditolak.");
      setDetailOpen(false);
      setSelectedRequest(null);
      setRejectMode(false);
      setRejectNotes("");

      await loadRequests();
    } catch (err) {
      setError(err.message || "Gagal menolak pengajuan.");
    } finally {
      setProcessing(false);
    }
  }

  // ==========================================
  // FIELD COMPARISON
  // ==========================================

  function getChangedFields(request) {
    const oldData =
      request.oldData || request.previousData || request.currentData || {};

    const newData = request.requestedData || {};

    return Object.keys(FIELD_LABELS)
      .filter((field) => Object.prototype.hasOwnProperty.call(newData, field))
      .map((field) => ({
        field,
        label: FIELD_LABELS[field],
        oldValue: oldData[field],
        newValue: newData[field],
      }));
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20";

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-sm font-medium text-[#70B8AE]">Ilyon Academy</p>

        <h1 className="mt-1 text-2xl font-bold text-[#35485E]">
          Pengajuan Perubahan Profil Siswa
        </h1>

        <p className="mt-1 text-sm text-[#87919D]">
          Periksa dan kelola permintaan perubahan data siswa yang diajukan oleh
          orang tua.
        </p>
      </div>

      {/* Notifications */}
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

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E9ECEF] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#87919D]">Total Pengajuan</p>

          <p className="mt-3 text-2xl font-bold text-[#35485E]">
            {requests.length}
          </p>

          <p className="mt-3 text-xs text-[#87919D]">Seluruh pengajuan</p>
        </div>

        <div className="rounded-2xl border border-[#E9ECEF] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#87919D]">Menunggu</p>

          <p className="mt-3 text-2xl font-bold text-yellow-600">
            {pendingCount}
          </p>

          <p className="mt-3 text-xs text-[#87919D]">Perlu ditinjau admin</p>
        </div>

        <div className="rounded-2xl border border-[#E9ECEF] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#87919D]">Disetujui</p>

          <p className="mt-3 text-2xl font-bold text-green-600">
            {approvedCount}
          </p>

          <p className="mt-3 text-xs text-[#87919D]">Pengajuan diterima</p>
        </div>

        <div className="rounded-2xl border border-[#E9ECEF] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#87919D]">Ditolak</p>

          <p className="mt-3 text-2xl font-bold text-red-500">
            {rejectedCount}
          </p>

          <p className="mt-3 text-xs text-[#87919D]">
            Pengajuan tidak diterima
          </p>
        </div>
      </div>

      {/* Request List */}
      <section className="overflow-hidden rounded-2xl border border-[#E9ECEF] bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#35485E]">Daftar Pengajuan</h2>

              <p className="mt-1 text-sm text-[#87919D]">
                Tinjau perubahan data yang diajukan.
              </p>
            </div>

            <button
              type="button"
              onClick={loadRequests}
              disabled={loading}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-[#35485E] transition hover:bg-gray-50 disabled:opacity-50"
            >
              {loading ? "Memuat..." : "↻ Muat Ulang"}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama siswa, kode, atau pengaju..."
              className={inputClass}
            />

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Semua Status</option>

              {STATUS_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4">Siswa</th>
                <th className="px-5 py-4">Pengaju</th>
                <th className="px-5 py-4">Tanggal Pengajuan</th>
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
                    Memuat pengajuan...
                  </td>
                </tr>
              ) : paginatedRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    Tidak ada pengajuan perubahan profil.
                  </td>
                </tr>
              ) : (
                paginatedRequests.map((request) => (
                  <tr
                    key={getRequestId(request)}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#35485E]">
                        {request.studentName ||
                          request.studentFullName ||
                          request.fullName ||
                          "-"}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {request.studentCode || "-"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {request.requesterName || request.parentName || "-"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDateTime(request.createdAt || request.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          STATUS_STYLES[request.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {formatStatus(request.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => openDetail(request)}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#35485E] transition hover:bg-gray-50"
                        >
                          Lihat Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gray-500">
            Menampilkan {paginatedRequests.length} dari{" "}
            {filteredRequests.length} pengajuan
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40"
            >
              Sebelumnya
            </button>

            <span className="text-xs text-gray-500">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {/* Detail Modal */}
      {detailOpen && selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6">
            {/* Modal Header */}
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#70B8AE]">
                  Pemeriksaan Pengajuan
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#35485E]">
                  Detail Perubahan Profil
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selectedRequest.studentName ||
                    selectedRequest.studentFullName ||
                    selectedRequest.fullName ||
                    "Siswa"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetail}
                disabled={processing}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* Request Information */}
            <div className="mb-6 grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Nama Pengaju</p>

                <p className="mt-1 text-sm font-semibold text-[#35485E]">
                  {selectedRequest.requesterName ||
                    selectedRequest.parentName ||
                    "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Tanggal Pengajuan</p>

                <p className="mt-1 text-sm font-semibold text-[#35485E]">
                  {formatDateTime(
                    selectedRequest.createdAt || selectedRequest.created_at,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Kode Siswa</p>

                <p className="mt-1 text-sm font-semibold text-[#35485E]">
                  {selectedRequest.studentCode || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Status Pengajuan</p>

                <p className="mt-1 text-sm font-semibold text-[#35485E]">
                  {formatStatus(selectedRequest.status)}
                </p>
              </div>
            </div>

            {/* Comparison */}
            <div>
              <h3 className="mb-3 font-bold text-[#35485E]">
                Perbandingan Data
              </h3>

              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Kolom</th>
                      <th className="px-4 py-3">Data Saat Ini</th>
                      <th className="px-4 py-3">Data Diajukan</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {getChangedFields(selectedRequest).length === 0 ? (
                      <tr>
                        <td
                          colSpan="3"
                          className="px-4 py-8 text-center text-gray-400"
                        >
                          Data perubahan tidak tersedia.
                        </td>
                      </tr>
                    ) : (
                      getChangedFields(selectedRequest).map((item) => (
                        <tr key={item.field}>
                          <td className="px-4 py-3 font-semibold text-[#35485E]">
                            {item.label}
                          </td>

                          <td className="px-4 py-3 text-gray-500">
                            {formatValue(item.field, item.oldValue)}
                          </td>

                          <td className="px-4 py-3 font-medium text-[#529F93]">
                            {formatValue(item.field, item.newValue)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Review Notes */}
            {selectedRequest.reviewNotes && (
              <div className="mt-5 rounded-xl border border-gray-200 p-4">
                <p className="text-xs font-semibold text-gray-500">
                  Catatan Pemeriksaan
                </p>

                <p className="mt-2 text-sm text-[#35485E]">
                  {selectedRequest.reviewNotes}
                </p>
              </div>
            )}

            {/* Reject Form */}
            {rejectMode && selectedRequest.status === "pending" && (
              <form
                onSubmit={handleReject}
                className="mt-6 rounded-xl border border-red-100 bg-red-50/50 p-4"
              >
                <label className="block text-sm font-semibold text-[#35485E]">
                  Catatan Penolakan *
                </label>

                <textarea
                  value={rejectNotes}
                  onChange={(event) => setRejectNotes(event.target.value)}
                  required
                  maxLength={1000}
                  rows={4}
                  placeholder="Tuliskan alasan penolakan pengajuan..."
                  className={`${inputClass} mt-2 bg-white`}
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {rejectNotes.length}/1000 karakter
                </p>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => {
                      setRejectMode(false);
                      setRejectNotes("");
                    }}
                    className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={processing || !rejectNotes.trim()}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {processing ? "Memproses..." : "Konfirmasi Penolakan"}
                  </button>
                </div>
              </form>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-gray-100 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={closeDetail}
                disabled={processing}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Tutup
              </button>

              {selectedRequest.status === "pending" && !rejectMode && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => setRejectMode(true)}
                    className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Tolak Pengajuan
                  </button>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleApprove}
                    className="rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#438C81] disabled:opacity-50"
                  >
                    {processing ? "Memproses..." : "Setujui Pengajuan"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
