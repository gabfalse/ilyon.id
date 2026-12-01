import { useEffect, useState } from "react";
import { getStudentRecapReport } from "../../../Services/ReportService";
import { getBranches } from "../../../Services/BranchService";

const INITIAL_FILTERS = {
  startDate: "",
  endDate: "",
  primaryBranchId: "",
  status: "",
  search: "",
  page: 1,
  limit: 10,
};

const STATUS_LABELS = {
  active: "Aktif",
  inactive: "Tidak Aktif",
  graduated: "Lulus",
  transferred: "Pindah",
  withdrawn: "Mengundurkan Diri",
};

function SummaryCard({ title, value, description }) {
  return (
    <div className="rounded-2xl border border-[#E9E6DD] bg-white p-5">
      <p className="text-sm font-medium text-[#78818A]">{title}</p>
      <p className="mt-2 text-3xl font-bold text-[#35485E]">
        {Number(value || 0).toLocaleString("id-ID")}
      </p>
      <p className="mt-1 text-xs text-[#929AA1]">{description}</p>
    </div>
  );
}

export default function AcademicReportPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [report, setReport] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBranches() {
    try {
      const response = await getBranches();
      setBranches(response?.data || []);
    } catch (err) {
      console.error("Gagal memuat cabang:", err);
    }
  }

  async function loadReport(customFilters = filters) {
    try {
      setLoading(true);
      setError("");

      const response = await getStudentRecapReport(customFilters);

      setReport(response?.data || null);
    } catch (err) {
      console.error("Gagal memuat laporan:", err);
      setError(err.message || "Gagal memuat laporan akademik.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBranches();
    loadReport(INITIAL_FILTERS);
  }, []);

  function updateFilter(name, value) {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
      page: 1,
    }));
  }

  function handleSearch(event) {
    event.preventDefault();
    loadReport({ ...filters, page: 1 });
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    loadReport(INITIAL_FILTERS);
  }

  const summary = report?.summary || {};
  const students = report?.students || report?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#70AFA5]">Laporan / Akademik</p>
        <h1 className="mt-1 text-2xl font-bold text-[#35485E]">
          Laporan Akademik
        </h1>
        <p className="mt-1 text-sm text-[#78818A]">
          Rekap dan pemantauan data akademik Ilyon Academy.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E9E6DD] bg-white p-5">
        <h2 className="text-lg font-bold text-[#35485E]">Rekap Data Siswa</h2>
        <p className="mt-1 text-sm text-[#78818A]">
          Ringkasan dan daftar siswa berdasarkan periode, cabang, dan status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Siswa"
          value={summary.totalStudents}
          description="Seluruh siswa terdaftar"
        />
        <SummaryCard
          title="Siswa Aktif"
          value={summary.activeStudents}
          description="Status siswa aktif"
        />
        <SummaryCard
          title="Siswa Tidak Aktif"
          value={summary.inactiveStudents}
          description="Status siswa tidak aktif"
        />
        <SummaryCard
          title="Siswa Baru"
          value={summary.newStudents}
          description="Sesuai periode pendaftaran"
        />
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-[#E9E6DD] bg-white p-5"
      >
        <h3 className="mb-4 font-bold text-[#35485E]">Filter Laporan</h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="mb-1 block text-sm text-[#66717C]">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter("startDate", e.target.value)}
              className="w-full rounded-xl border border-[#E3E5E7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-[#66717C]">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => updateFilter("endDate", e.target.value)}
              className="w-full rounded-xl border border-[#E3E5E7] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-[#66717C]">Cabang</label>
            <select
              value={filters.primaryBranchId}
              onChange={(e) => updateFilter("primaryBranchId", e.target.value)}
              className="w-full rounded-xl border border-[#E3E5E7] px-3 py-2 text-sm"
            >
              <option value="">Semua Cabang</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-[#66717C]">Status</label>
            <select
              value={filters.status}
              onChange={(e) => updateFilter("status", e.target.value)}
              className="w-full rounded-xl border border-[#E3E5E7] px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-[#66717C]">
              Cari Siswa
            </label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              placeholder="Nama atau kode siswa"
              className="w-full rounded-xl border border-[#E3E5E7] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#438C81] disabled:opacity-50"
          >
            Terapkan Filter
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-[#E3E5E7] px-5 py-2.5 text-sm font-semibold text-[#536273] hover:bg-[#F8F8F6]"
          >
            Reset
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-[#E9E6DD] bg-white">
        <div className="border-b border-[#E9E6DD] p-5">
          <h3 className="font-bold text-[#35485E]">Daftar Rekap Siswa</h3>
          <p className="mt-1 text-sm text-[#78818A]">
            Data siswa berdasarkan filter yang dipilih.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-[#78818A]">
            Memuat laporan...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-600">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#F8F7F2] text-[#66717C]">
                <tr>
                  <th className="px-5 py-3">No.</th>
                  <th className="px-5 py-3">Kode Siswa</th>
                  <th className="px-5 py-3">Nama Siswa</th>
                  <th className="px-5 py-3">Cabang</th>
                  <th className="px-5 py-3">Sekolah</th>
                  <th className="px-5 py-3">Tanggal Daftar</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0EEE8]">
                {students.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-10 text-center text-[#929AA1]"
                    >
                      Tidak ada data siswa.
                    </td>
                  </tr>
                ) : (
                  students.map((student, index) => (
                    <tr key={student.id} className="hover:bg-[#FCFBF8]">
                      <td className="px-5 py-4">
                        {(filters.page - 1) * filters.limit + index + 1}
                      </td>
                      <td className="px-5 py-4 font-medium text-[#35485E]">
                        {student.studentCode || "-"}
                      </td>
                      <td className="px-5 py-4 font-medium text-[#35485E]">
                        {student.fullName || "-"}
                      </td>
                      <td className="px-5 py-4">
                        {student.primaryBranchName || "-"}
                      </td>
                      <td className="px-5 py-4">{student.schoolName || "-"}</td>
                      <td className="px-5 py-4">
                        {student.createdAt
                          ? new Date(student.createdAt).toLocaleDateString(
                              "id-ID",
                            )
                          : "-"}
                      </td>
                      <td className="px-5 py-4">
                        {STATUS_LABELS[student.status] || student.status}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
