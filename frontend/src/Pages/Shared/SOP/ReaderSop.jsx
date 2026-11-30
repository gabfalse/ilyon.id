import { useCallback, useEffect, useState } from "react";
import {
  getReaderSops,
  getReaderSopDetail,
  acknowledgeSop,
} from "../../../Services/SopService";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ==========================================
// HELPER
// ==========================================

function formatDate(value) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getErrorMessage(error, fallback) {
  return error?.message || fallback;
}

// Hanya izinkan elemen HTML yang aman untuk konten SOP.
function sanitizeHtml(html = "") {
  if (typeof window === "undefined") return "";

  const parser = new DOMParser();
  const document = parser.parseFromString(html, "text/html");

  const allowedTags = new Set([
    "P",
    "BR",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "UL",
    "OL",
    "LI",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "BLOCKQUOTE",
    "TABLE",
    "THEAD",
    "TBODY",
    "TR",
    "TH",
    "TD",
    "A",
    "SPAN",
    "DIV",
  ]);

  const allowedAttributes = new Set(["href", "title", "colspan", "rowspan"]);

  function cleanNode(node) {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType !== Node.ELEMENT_NODE) return;

      if (!allowedTags.has(child.tagName)) {
        child.replaceWith(document.createTextNode(child.textContent || ""));
        return;
      }

      [...child.attributes].forEach((attribute) => {
        const name = attribute.name.toLowerCase();

        if (!allowedAttributes.has(name)) {
          child.removeAttribute(attribute.name);
        }
      });

      if (child.tagName === "A") {
        const href = child.getAttribute("href") || "";

        if (
          !href.startsWith("https://") &&
          !href.startsWith("http://") &&
          !href.startsWith("mailto:")
        ) {
          child.removeAttribute("href");
        } else {
          child.setAttribute("target", "_blank");
          child.setAttribute("rel", "noopener noreferrer");
        }
      }

      cleanNode(child);
    });
  }

  cleanNode(document.body);

  return document.body.innerHTML;
}

// ==========================================
// COMPONENT
// ==========================================

export default function ReaderSop() {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [selectedDocument, setSelectedDocument] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD SOP LIST
  // ==========================================

  const loadDocuments = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError("");

        const response = await getReaderSops({
          page,
          limit: pagination.limit,
          search: submittedSearch,
        });

        setDocuments(response.data || []);
        setPagination(
          response.pagination || {
            page,
            limit: 10,
            total: 0,
            totalPages: 0,
          },
        );
      } catch (err) {
        setError(getErrorMessage(err, "Gagal mengambil daftar SOP."));
      } finally {
        setLoading(false);
      }
    },
    [pagination.limit, submittedSearch],
  );

  useEffect(() => {
    loadDocuments(1);
  }, [loadDocuments]);

  // ==========================================
  // LOAD SOP DETAIL
  // ==========================================

  const handleOpenDetail = async (id) => {
    try {
      setDetailLoading(true);
      setError("");
      setSuccess("");

      const response = await getReaderSopDetail(id);

      setSelectedDocument(response.data || null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengambil detail SOP."));
    } finally {
      setDetailLoading(false);
    }
  };

  // ==========================================
  // ACKNOWLEDGE SOP
  // ==========================================

  const handleAcknowledge = async () => {
    if (!selectedDocument) return;

    const confirmed = window.confirm(
      "Apakah Anda yakin telah membaca dan memahami dokumen SOP ini?",
    );

    if (!confirmed) return;

    try {
      setAcknowledging(true);
      setError("");
      setSuccess("");

      await acknowledgeSop(selectedDocument.id);

      setSelectedDocument((previous) => ({
        ...previous,
        isAcknowledged: true,
        acknowledgedAt: new Date().toISOString(),
      }));

      setSuccess("Konfirmasi pembacaan SOP berhasil dicatat.");

      await loadDocuments(pagination.page);
    } catch (err) {
      setError(
        getErrorMessage(err, "Gagal mencatat konfirmasi pembacaan SOP."),
      );
    } finally {
      setAcknowledging(false);
    }
  };

  // ==========================================
  // SEARCH
  // ==========================================

  const handleSearch = (event) => {
    event.preventDefault();
    setSubmittedSearch(search.trim());
  };

  const handleResetSearch = () => {
    setSearch("");
    setSubmittedSearch("");
  };

  // ==========================================
  // BACK TO LIST
  // ==========================================

  const handleBack = () => {
    setSelectedDocument(null);
    setError("");
    setSuccess("");
  };

  // ==========================================
  // DETAIL VIEW
  // ==========================================

  if (detailLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#70B8AE] border-t-transparent" />
          <p className="mt-4 text-sm text-[#64748B]">Memuat dokumen SOP...</p>
        </div>
      </div>
    );
  }

  if (selectedDocument) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#35485E] transition hover:bg-[#F4F8F7]"
          >
            <span>←</span>
            Kembali ke Daftar SOP
          </button>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              selectedDocument.isAcknowledged
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {selectedDocument.isAcknowledged ? "Sudah Dibaca" : "Belum Dibaca"}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[#EAF5F2] px-3 py-1.5 text-xs font-bold text-[#438D82]">
              {selectedDocument.categoryName || "Tanpa Kategori"}
            </span>

            <span className="rounded-lg bg-[#F2F4F7] px-3 py-1.5 text-xs font-semibold text-[#64748B]">
              {selectedDocument.sopCode}
            </span>

            <span className="rounded-lg bg-[#FFF6DF] px-3 py-1.5 text-xs font-bold text-[#98721B]">
              Versi {selectedDocument.versionNumber}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold leading-tight text-[#35485E] sm:text-3xl">
            {selectedDocument.sopName}
          </h1>

          {selectedDocument.description && (
            <p className="mt-4 leading-relaxed text-[#64748B]">
              {selectedDocument.description}
            </p>
          )}

          <div className="mt-6 grid gap-4 rounded-xl bg-[#F8FAF9] p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                Tanggal Berlaku
              </p>
              <p className="mt-1 text-sm font-semibold text-[#35485E]">
                {formatDate(selectedDocument.effectiveDate)}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                Tanggal Publikasi
              </p>
              <p className="mt-1 text-sm font-semibold text-[#35485E]">
                {formatDate(selectedDocument.publishedAt)}
              </p>
            </div>
          </div>

          {selectedDocument.revisionNotes && (
            <div className="mt-5 rounded-xl border border-[#F1E5BD] bg-[#FFFBED] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#98721B]">
                Catatan Revisi
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#6F5B2D]">
                {selectedDocument.revisionNotes}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <h2 className="text-lg font-extrabold text-[#35485E]">Isi Dokumen</h2>

          {selectedDocument.sections?.length > 0 ? (
            selectedDocument.sections.map((section, index) => (
              <section
                key={section.id || index}
                className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm sm:p-7"
              >
                <h3 className="mb-4 border-b border-[#EDF1EF] pb-3 text-base font-bold text-[#35485E]">
                  {section.sectionTitle || `Bagian ${index + 1}`}
                </h3>

                {section.contentFormat === "html" ? (
                  <div
                    className="prose prose-sm max-w-none break-words text-[#475569] prose-headings:text-[#35485E] prose-a:text-[#438D82] prose-strong:text-[#35485E] prose-th:bg-[#F4F8F7] prose-th:text-[#35485E] prose-td:border-[#E5EAE7] prose-th:border-[#E5EAE7]"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(section.sectionContent || ""),
                    }}
                  />
                ) : section.contentFormat === "markdown" ? (
                  <div className="prose prose-sm max-w-none break-words text-[#475569] prose-headings:font-bold prose-headings:text-[#35485E] prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:leading-8 prose-a:text-[#438D82] prose-a:font-semibold prose-strong:text-[#35485E] prose-blockquote:border-l-[#70B8AE] prose-blockquote:text-[#64748B] prose-li:marker:text-[#529F93] prose-table:w-full prose-table:border-collapse prose-th:border prose-th:border-[#DCE5E3] prose-th:bg-[#F4F8F7] prose-th:px-3 prose-th:py-2 prose-th:text-left prose-td:border prose-td:border-[#DCE5E3] prose-td:px-3 prose-td:py-2">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ children, href, ...props }) => {
                          const safeHref =
                            href &&
                            (/^https:\/\//i.test(href) ||
                              /^http:\/\//i.test(href) ||
                              /^mailto:/i.test(href));

                          return safeHref ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              {...props}
                            >
                              {children}
                            </a>
                          ) : (
                            <span>{children}</span>
                          );
                        },
                      }}
                    >
                      {section.sectionContent || ""}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap break-words text-sm leading-8 text-[#475569]">
                    {section.sectionContent || ""}
                  </div>
                )}
              </section>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-[#DCE5E3] bg-white p-8 text-center text-sm text-[#94A3B8]">
              Belum ada isi dokumen.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#DCE5E3] bg-white p-5 shadow-sm sm:p-6">
          {selectedDocument.isAcknowledged ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold text-emerald-700">
                  <span className="mr-2">✓</span>
                  Konfirmasi pembacaan telah tercatat
                </p>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Dicatat pada {formatDate(selectedDocument.acknowledgedAt)}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold text-[#35485E]">
                  Sudah membaca dokumen ini?
                </p>
                <p className="mt-1 text-sm text-[#64748B]">
                  Konfirmasikan bahwa Anda telah membaca dan memahami isi SOP.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAcknowledge}
                disabled={acknowledging}
                className="rounded-xl bg-[#529F93] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#438D82] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {acknowledging ? "Menyimpan..." : "Saya Telah Membaca"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // LIST VIEW
  // ==========================================

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#35485E]">Dokumen SOP</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          Baca dan pahami standar operasional serta dokumen resmi Ilyon Academy.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-sm sm:flex-row"
      >
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari nama atau kode dokumen SOP..."
          className="min-w-0 flex-1 rounded-xl border border-[#DCE5E3] bg-[#FCFAF5] px-4 py-3 text-sm text-[#35485E] outline-none transition placeholder:text-[#A0AAA8] focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20"
        />

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-[#529F93] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#438D82] sm:flex-none"
          >
            Cari
          </button>

          <button
            type="button"
            onClick={handleResetSearch}
            className="flex-1 rounded-xl border border-[#DCE5E3] px-5 py-3 text-sm font-semibold text-[#64748B] transition hover:bg-[#F4F8F7] sm:flex-none"
          >
            Reset
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#64748B]">
          Total dokumen:{" "}
          <span className="font-bold text-[#35485E]">{pagination.total}</span>
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[250px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#70B8AE] border-t-transparent" />
            <p className="mt-4 text-sm text-[#64748B]">Memuat daftar SOP...</p>
          </div>
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DCE5E3] bg-white px-6 py-14 text-center">
          <div className="text-4xl">📄</div>
          <h2 className="mt-4 font-bold text-[#35485E]">
            Belum Ada Dokumen SOP
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#94A3B8]">
            Belum ada dokumen SOP yang dipublikasikan untuk role akun Anda.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {documents.map((document) => (
            <article
              key={document.id}
              className="rounded-2xl border border-[#E5EAE7] bg-white p-5 shadow-sm transition hover:border-[#B8D8D1] hover:shadow-md sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#EAF5F2] px-3 py-1 text-xs font-bold text-[#438D82]">
                      {document.categoryName || "Tanpa Kategori"}
                    </span>

                    <span className="rounded-lg bg-[#F2F4F7] px-3 py-1 text-xs font-semibold text-[#64748B]">
                      {document.sopCode}
                    </span>

                    <span className="rounded-lg bg-[#FFF6DF] px-3 py-1 text-xs font-bold text-[#98721B]">
                      Versi {document.versionNumber}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#35485E]">
                    {document.sopName}
                  </h2>

                  {document.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#64748B]">
                      {document.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#94A3B8]">
                    <span>Berlaku: {formatDate(document.effectiveDate)}</span>
                    <span>
                      Dipublikasikan: {formatDate(document.publishedAt)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      document.isAcknowledged
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {document.isAcknowledged
                      ? "✓ Sudah Dibaca"
                      : "Belum Dibaca"}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleOpenDetail(document.id)}
                    className="rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#438D82]"
                  >
                    Baca Dokumen
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5EAE7] bg-white p-4">
          <p className="text-sm text-[#64748B]">
            Halaman {pagination.page} dari {pagination.totalPages}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadDocuments(pagination.page - 1)}
              className="rounded-lg border border-[#DCE5E3] px-4 py-2 text-sm font-semibold text-[#35485E] transition hover:bg-[#F4F8F7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadDocuments(pagination.page + 1)}
              className="rounded-lg border border-[#DCE5E3] px-4 py-2 text-sm font-semibold text-[#35485E] transition hover:bg-[#F4F8F7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
