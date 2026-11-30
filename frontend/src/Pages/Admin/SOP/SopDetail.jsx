import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  getSopManagementDetail,
  getSopAudienceRoles,
  updateSopAudience,
  createSopVersion,
  updateSopVersion,
  publishSopVersion,
} from "../../../Services/SopService";

// ==========================================
// KONFIGURASI
// ==========================================

const DOCUMENT_TYPES = {
  sop: "Standar Operasional Prosedur",
  form: "Formulir",
  template: "Template",
  reference: "Dokumen Referensi",
  policy: "Kebijakan",
};

const STATUS_CONFIG = {
  draft: {
    label: "Draft",
    className: "bg-amber-100 text-amber-700",
  },
  published: {
    label: "Published",
    className: "bg-emerald-100 text-emerald-700",
  },
  superseded: {
    label: "Digantikan",
    className: "bg-slate-100 text-slate-600",
  },
  archived: {
    label: "Diarsipkan",
    className: "bg-rose-100 text-rose-700",
  },
  pending_approval: {
    label: "Menunggu Persetujuan",
    className: "bg-blue-100 text-blue-700",
  },
  rejected: {
    label: "Ditolak",
    className: "bg-rose-100 text-rose-700",
  },
};

const EMPTY_SECTION = {
  sectionTitle: "",
  sectionContent: "",
  contentFormat: "markdown",
  sortOrder: 0,
};

// ==========================================
// HELPER
// ==========================================

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Tidak diketahui",
    className: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function normalizeSections(sections = []) {
  return [...sections]
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map((section, index) => ({
      sectionTitle: section.sectionTitle || "",
      sectionContent: section.sectionContent || "",
      contentFormat: section.contentFormat || "markdown",
      sortOrder: index + 1,
    }));
}

// ==========================================
// RENDERER ISI DOKUMEN
// ==========================================

function SectionContent({ section }) {
  const content = section.sectionContent || "";

  if (!content.trim()) {
    return <p className="text-sm italic text-slate-400">(Bagian kosong)</p>;
  }

  // MARKDOWN
  if (section.contentFormat === "markdown") {
    return (
      <div className="break-words text-sm leading-7 text-slate-700 [&_h1]:mb-4 [&_h1]:mt-6 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-bold [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_strong]:font-bold [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-teal-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_hr]:my-5 [&_hr]:border-slate-200 [&_a]:text-teal-700 [&_a]:underline [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-slate-300 [&_td]:px-3 [&_td]:py-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-slate-100 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:py-0.5">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ children, ...props }) => (
              <a {...props} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  }

  // HTML
  // HTML mentah tidak dieksekusi.
  if (section.contentFormat === "html") {
    return (
      <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
        {content}
      </div>
    );
  }

  // PLAIN TEXT
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
      {content}
    </p>
  );
}

// ==========================================
// KOMPONEN UTAMA
// ==========================================

export default function SopDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sop, setSop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [revisionNotes, setRevisionNotes] = useState("");
  const [sections, setSections] = useState([]);
  const [editingVersionId, setEditingVersionId] = useState(null);

  // State publikasi
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishTarget, setPublishTarget] = useState(null);
  const [effectiveDate, setEffectiveDate] = useState("");

  // State hak akses pembaca
  const [audienceRoles, setAudienceRoles] = useState([]);
  const [selectedAudienceRoleIds, setSelectedAudienceRoleIds] = useState([]);
  const [audienceLoading, setAudienceLoading] = useState(true);
  const [audienceSaving, setAudienceSaving] = useState(false);

  // ==========================================
  // LOAD DETAIL SOP
  // ==========================================

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getSopManagementDetail(id);
      const data = response.data;

      setSop(data);

      // Sinkronisasi hak akses dari database
      setSelectedAudienceRoleIds(
        (data.audiences || []).map((audience) => audience.roleId),
      );

      // Cari draft yang tersedia
      const draft = data.versions?.find(
        (version) => version.status === "draft",
      );

      if (draft) {
        setEditingVersionId(draft.id);
        setRevisionNotes(draft.revisionNotes || "");
        setSections(normalizeSections(draft.sections || []));
      } else {
        setEditingVersionId(null);
        setRevisionNotes("");
        setSections([]);
      }
    } catch (err) {
      setError(err.message || "Gagal memuat detail SOP.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  // ==========================================
  // LOAD DAFTAR ROLE PEMBACA
  // ==========================================

  const loadAudienceRoles = useCallback(async () => {
    try {
      setAudienceLoading(true);

      const response = await getSopAudienceRoles();

      setAudienceRoles(response.data || []);
    } catch (err) {
      setError(err.message || "Gagal memuat daftar role pembaca.");
    } finally {
      setAudienceLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudienceRoles();
  }, [loadAudienceRoles]);

  // ==========================================
  // KELOLA HAK AKSES PEMBACA
  // ==========================================

  function handleAudienceToggle(roleId) {
    if (sop?.status === "archived" || audienceSaving) return;

    setSelectedAudienceRoleIds((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );

    setError("");
    setSuccess("");
  }

  async function handleSaveAudience() {
    if (!sop || sop.status === "archived") return;

    try {
      setAudienceSaving(true);
      setError("");
      setSuccess("");

      const response = await updateSopAudience(id, selectedAudienceRoleIds);

      const updatedAudiences = response.data?.audiences || [];

      setSop((current) => ({
        ...current,
        audiences: updatedAudiences,
      }));

      setSelectedAudienceRoleIds(
        updatedAudiences.map((audience) => audience.roleId),
      );

      setSuccess(
        response.message || "Hak akses pembaca SOP berhasil diperbarui.",
      );
    } catch (err) {
      setError(err.message || "Gagal memperbarui hak akses pembaca SOP.");
    } finally {
      setAudienceSaving(false);
    }
  }

  const savedAudienceRoleIds = (sop?.audiences || []).map(
    (audience) => audience.roleId,
  );

  const hasAudienceChanges =
    selectedAudienceRoleIds.length !== savedAudienceRoleIds.length ||
    selectedAudienceRoleIds.some(
      (roleId) => !savedAudienceRoleIds.includes(roleId),
    );

  // ==========================================
  // KELOLA BAGIAN DOKUMEN
  // ==========================================

  function handleAddSection() {
    setSections((current) => [
      ...current,
      {
        ...EMPTY_SECTION,
        sortOrder: current.length + 1,
      },
    ]);
  }

  function handleRemoveSection(index) {
    setSections((current) =>
      current
        .filter((_, sectionIndex) => sectionIndex !== index)
        .map((section, sectionIndex) => ({
          ...section,
          sortOrder: sectionIndex + 1,
        })),
    );
  }

  function handleSectionChange(index, field, value) {
    setSections((current) =>
      current.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, [field]: value } : section,
      ),
    );
  }

  function handleMoveSection(index, direction) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= sections.length) return;

    setSections((current) => {
      const updated = [...current];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated.map((section, sectionIndex) => ({
        ...section,
        sortOrder: sectionIndex + 1,
      }));
    });
  }

  // ==========================================
  // REVISI
  // ==========================================

  function handleNewRevision() {
    setEditingVersionId(null);
    setRevisionNotes("");
    setSections([]);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function handleEditDraft(version) {
    setEditingVersionId(version.id);
    setRevisionNotes(version.revisionNotes || "");
    setSections(normalizeSections(version.sections || []));
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSaveDraft(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!sections.length) {
      setError("Tambahkan minimal satu bagian SOP.");
      return;
    }

    const invalidSection = sections.find(
      (section) => !section.sectionTitle.trim(),
    );

    if (invalidSection) {
      setError("Semua bagian wajib memiliki judul.");
      return;
    }

    const payload = {
      revisionNotes: revisionNotes.trim() || null,
      sections: sections.map((section, index) => ({
        sectionTitle: section.sectionTitle.trim(),
        sectionContent: section.sectionContent,
        contentFormat: section.contentFormat,
        sortOrder: index + 1,
      })),
    };

    try {
      setSaving(true);

      let response;

      if (editingVersionId) {
        response = await updateSopVersion(id, editingVersionId, payload);
      } else {
        response = await createSopVersion(id, payload);
      }

      setSuccess(response.message || "Draft revisi berhasil disimpan.");

      await loadDetail();
    } catch (err) {
      setError(err.message || "Gagal menyimpan draft revisi.");
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // PUBLIKASI
  // ==========================================

  function handleOpenPublishModal(version) {
    if (version.status !== "draft") {
      setError("Hanya revisi berstatus draft yang dapat diterbitkan.");
      return;
    }

    if (!version.sections?.length) {
      setError("Revisi SOP belum memiliki isi.");
      return;
    }

    setError("");
    setSuccess("");
    setPublishTarget(version);
    setEffectiveDate("");
    setShowPublishModal(true);
  }

  function handleClosePublishModal() {
    if (publishing) return;

    setShowPublishModal(false);
    setPublishTarget(null);
    setEffectiveDate("");
  }

  async function handlePublishVersion(event) {
    event.preventDefault();

    if (!publishTarget) return;

    try {
      setPublishing(true);
      setError("");
      setSuccess("");

      // Service menerima effectiveDate sebagai nilai,
      // bukan objek payload.
      const response = await publishSopVersion(
        id,
        publishTarget.id,
        effectiveDate || null,
      );

      setShowPublishModal(false);
      setPublishTarget(null);
      setEffectiveDate("");

      await loadDetail();

      setSuccess(response.message || "Revisi SOP berhasil diterbitkan.");
    } catch (err) {
      setError(err.message || "Gagal menerbitkan revisi SOP.");
    } finally {
      setPublishing(false);
    }
  }

  // ==========================================
  // LOADING DAN ERROR
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-slate-500">Memuat detail dokumen SOP...</p>
      </div>
    );
  }

  if (!sop) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <p className="text-sm text-rose-700">
          {error || "Dokumen SOP tidak ditemukan."}
        </p>

        <button
          type="button"
          onClick={() => navigate("/admin/sop-management")}
          className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali
        </button>
      </div>
    );
  }

  const hasDraft = Boolean(editingVersionId);
  const isArchived = sop.status === "archived";

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate("/admin/sop-management")}
            className="mb-3 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            ← Kembali ke SOP Management
          </button>

          <h1 className="text-2xl font-bold text-slate-800">
            Detail Dokumen SOP
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Kelola isi, revisi, hak akses, dan riwayat dokumen SOP.
          </p>
        </div>

        <StatusBadge status={sop.status} />
      </div>

      {/* INFORMASI DOKUMEN */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Informasi Dokumen
          </h2>

          <p className="text-sm text-slate-500">Identitas utama dokumen SOP.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Kode Dokumen" value={sop.sopCode} />
          <InfoItem label="Nama Dokumen" value={sop.sopName} />
          <InfoItem label="Kategori" value={sop.categoryName} />

          <InfoItem
            label="Jenis Dokumen"
            value={DOCUMENT_TYPES[sop.documentType] || sop.documentType}
          />

          <InfoItem label="Dibuat" value={formatDate(sop.createdAt)} />

          <InfoItem
            label="Terakhir Diperbarui"
            value={formatDate(sop.updatedAt)}
          />
        </div>

        {sop.description && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Deskripsi
            </p>

            <p className="text-sm leading-6 text-slate-700">
              {sop.description}
            </p>
          </div>
        )}
      </section>

      {/* HAK AKSES PEMBACA */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Hak Akses Pembaca
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Tentukan role yang diperbolehkan membaca dokumen ini. Perubahan
              berlaku untuk seluruh versi SOP.
            </p>
          </div>

          <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {selectedAudienceRoleIds.length} role dipilih
          </span>
        </div>

        {isArchived && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-sm text-amber-800">
              Hak akses tidak dapat diubah karena dokumen telah diarsipkan.
            </p>
          </div>
        )}

        {audienceLoading ? (
          <div className="mt-5 rounded-xl bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-500">
              Memuat daftar role pembaca...
            </p>
          </div>
        ) : audienceRoles.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-500">
              Tidak ada role yang tersedia.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {audienceRoles.map((role) => {
              const checked = selectedAudienceRoleIds.includes(role.id);

              return (
                <label
                  key={role.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                    checked
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 bg-white hover:border-teal-200 hover:bg-slate-50"
                  } ${
                    isArchived || audienceSaving
                      ? "cursor-not-allowed opacity-60"
                      : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleAudienceToggle(role.id)}
                    disabled={isArchived || audienceSaving}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />

                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-800">
                      {role.roleName || role.roleCode}
                    </span>

                    <span className="mt-1 block text-xs text-slate-400">
                      {role.roleCode}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* ROLE YANG SAAT INI TERSIMPAN */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Hak Akses Tersimpan
          </p>

          <div className="flex flex-wrap gap-2">
            {sop.audiences?.length > 0 ? (
              sop.audiences.map((audience) => (
                <span
                  key={audience.roleId || audience.id}
                  className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-700"
                >
                  {audience.roleName || audience.roleCode}
                </span>
              ))
            ) : (
              <p className="text-sm text-slate-400">
                Belum ada role pembaca yang ditentukan.
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-slate-400">
            Super Admin tetap memiliki akses khusus meskipun tidak dipilih pada
            daftar role.
          </p>

          <button
            type="button"
            onClick={handleSaveAudience}
            disabled={
              isArchived ||
              audienceLoading ||
              audienceSaving ||
              !hasAudienceChanges
            }
            className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {audienceSaving ? "Menyimpan Hak Akses..." : "Simpan Hak Akses"}
          </button>
        </div>
      </section>

      {/* PESAN */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* EDITOR REVISI */}
      {!isArchived && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {hasDraft ? "Edit Draft Revisi" : "Buat Revisi Baru"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {hasDraft
                  ? "Perubahan hanya berlaku pada versi draft."
                  : "Tambahkan bagian-bagian dokumen untuk membuat versi baru."}
              </p>
            </div>

            {hasDraft && <StatusBadge status="draft" />}
          </div>

          <form onSubmit={handleSaveDraft} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Catatan Revisi
              </label>

              <textarea
                value={revisionNotes}
                onChange={(event) => setRevisionNotes(event.target.value)}
                rows={3}
                maxLength={5000}
                placeholder="Jelaskan perubahan pada revisi ini..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-bold text-slate-800">Bagian Dokumen</h3>

                <p className="text-xs text-slate-500">
                  Minimal satu bagian harus tersedia.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddSection}
                className="rounded-xl bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-100"
              >
                + Tambah Bagian
              </button>
            </div>

            {sections.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-sm font-semibold text-slate-600">
                  Belum ada bagian dokumen.
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Klik tombol Tambah Bagian untuk memulai.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {sections.map((section, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-700">
                        {index + 1}
                      </span>

                      <h4 className="text-sm font-bold text-slate-700">
                        Bagian {index + 1}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveSection(index, -1)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-30"
                        title="Pindah ke atas"
                      >
                        ↑
                      </button>

                      <button
                        type="button"
                        disabled={index === sections.length - 1}
                        onClick={() => handleMoveSection(index, 1)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-30"
                        title="Pindah ke bawah"
                      >
                        ↓
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveSection(index)}
                        className="rounded-lg bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-600 hover:bg-rose-100"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Judul Bagian
                      </label>

                      <input
                        type="text"
                        value={section.sectionTitle}
                        onChange={(event) =>
                          handleSectionChange(
                            index,
                            "sectionTitle",
                            event.target.value,
                          )
                        }
                        maxLength={200}
                        required
                        placeholder="Contoh: Tujuan"
                        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Format Konten
                      </label>

                      <select
                        value={section.contentFormat}
                        onChange={(event) =>
                          handleSectionChange(
                            index,
                            "contentFormat",
                            event.target.value,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                      >
                        <option value="markdown">Markdown</option>
                        <option value="plain_text">Plain Text</option>
                        <option value="html">HTML (teks biasa)</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Isi Bagian
                      </label>

                      <textarea
                        value={section.sectionContent}
                        onChange={(event) =>
                          handleSectionChange(
                            index,
                            "sectionContent",
                            event.target.value,
                          )
                        }
                        rows={7}
                        placeholder="Tuliskan isi bagian dokumen..."
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-teal-500"
                      />
                    </div>

                    {section.contentFormat === "markdown" &&
                      section.sectionContent.trim() && (
                        <details className="rounded-xl border border-teal-100 bg-teal-50/50 p-3">
                          <summary className="cursor-pointer text-xs font-semibold text-teal-700">
                            Lihat Pratinjau Markdown
                          </summary>

                          <div className="mt-3 rounded-lg bg-white p-4">
                            <SectionContent section={section} />
                          </div>
                        </details>
                      )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              {hasDraft && (
                <button
                  type="button"
                  onClick={handleNewRevision}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batalkan Edit
                </button>
              )}

              <button
                type="submit"
                disabled={saving || sections.length === 0}
                className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Menyimpan..."
                  : hasDraft
                    ? "Simpan Perubahan Draft"
                    : "Simpan Draft Revisi"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* RIWAYAT VERSI */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Riwayat Versi Dokumen
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Seluruh versi dan perubahan dokumen tersimpan di sini.
          </p>
        </div>

        {!sop.versions?.length ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-sm font-semibold text-slate-600">
              Belum ada riwayat revisi.
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Buat draft revisi pertama melalui editor di atas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sop.versions.map((version) => (
              <div
                key={version.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-800">
                        Versi {version.versionNumber}
                      </h3>

                      <StatusBadge status={version.status} />
                    </div>

                    <p className="mt-2 text-sm text-slate-600">
                      {version.revisionNotes || "Tidak ada catatan revisi."}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                      <span>Dibuat: {formatDate(version.createdAt)}</span>

                      <span>Berlaku: {formatDate(version.effectiveDate)}</span>

                      <span>
                        Dipublikasikan: {formatDate(version.publishedAt)}
                      </span>
                    </div>
                  </div>

                  {version.status === "draft" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditDraft(version)}
                        className="rounded-lg bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100"
                      >
                        Edit Draft
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPublishModal(version)}
                        disabled={publishing || isArchived}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Terbitkan Revisi
                      </button>
                    </div>
                  )}
                </div>

                {version.sections?.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                      Isi Dokumen
                    </p>

                    {normalizeSections(version.sections).map(
                      (section, sectionIndex) => (
                        <div
                          key={`${version.id}-${sectionIndex}`}
                          className="rounded-lg bg-slate-50 p-4"
                        >
                          <h4 className="border-b border-slate-200 pb-2 text-sm font-bold text-slate-800">
                            {section.sectionTitle}
                          </h4>

                          <div className="mt-3">
                            <SectionContent section={section} />
                          </div>

                          <p className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-400">
                            Format: {section.contentFormat}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODAL PUBLIKASI */}
      {showPublishModal && publishTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleClosePublishModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-modal-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <span className="text-xl">✓</span>
              </div>

              <h2
                id="publish-modal-title"
                className="text-lg font-bold text-slate-800"
              >
                Terbitkan Revisi SOP
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Anda akan menerbitkan versi{" "}
                <strong>{publishTarget.versionNumber}</strong> dari dokumen{" "}
                <strong>{sop.sopCode}</strong> - {sop.sopName}.
              </p>
            </div>

            <form onSubmit={handlePublishVersion} className="space-y-5">
              <div>
                <label
                  htmlFor="effectiveDate"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Tanggal Berlaku
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    (Opsional)
                  </span>
                </label>

                <input
                  id="effectiveDate"
                  type="date"
                  value={effectiveDate}
                  onChange={(event) => setEffectiveDate(event.target.value)}
                  disabled={publishing}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
                />

                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Kosongkan jika dokumen tidak memerlukan tanggal berlaku
                  khusus.
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs leading-5 text-amber-800">
                  Setelah diterbitkan, revisi yang sebelumnya berstatus
                  Published akan otomatis berubah menjadi Digantikan. Revisi
                  yang diterbitkan tidak dapat diedit lagi.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleClosePublishModal}
                  disabled={publishing}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={publishing}
                  className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {publishing ? "Menerbitkan..." : "Ya, Terbitkan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// INFO ITEM
// ==========================================

function InfoItem({ label, value }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="text-sm font-semibold text-slate-700">{value || "-"}</p>
    </div>
  );
}
