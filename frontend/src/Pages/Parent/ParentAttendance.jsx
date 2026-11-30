import { useEffect, useState } from "react";

import {
  getMyParentDashboard,
  getMyParentStudentAttendance,
} from "../../Services/ParentService";

const initialSummary = {
  totalSessions: 0,
  present: 0,
  late: 0,
  sick: 0,
  permission: 0,
  absent: 0,
  attendancePercentage: 0,
};

export default function ParentAttendance() {
  const [children, setChildren] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [attendance, setAttendance] = useState(null);

  const [loadingChildren, setLoadingChildren] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  const [error, setError] = useState("");

  async function loadChildren() {
    try {
      setLoadingChildren(true);
      setError("");

      const response = await getMyParentDashboard();
      const linkedChildren = Array.isArray(response?.data?.children)
        ? response.data.children
        : [];

      setChildren(linkedChildren);

      setSelectedStudentId((current) => {
        if (linkedChildren.some((child) => child.id === current)) {
          return current;
        }

        return linkedChildren[0]?.id || "";
      });
    } catch (err) {
      setError(err.message || "Gagal mengambil daftar anak.");
    } finally {
      setLoadingChildren(false);
    }
  }

  async function loadAttendance(studentId) {
    if (!studentId) {
      setAttendance(null);
      return;
    }

    try {
      setLoadingAttendance(true);
      setError("");

      const response = await getMyParentStudentAttendance(studentId);

      setAttendance(response?.data || null);
    } catch (err) {
      setAttendance(null);
      setError(err.message || "Gagal mengambil riwayat kehadiran.");
    } finally {
      setLoadingAttendance(false);
    }
  }

  useEffect(() => {
    loadChildren();
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      loadAttendance(selectedStudentId);
    } else {
      setAttendance(null);
    }
  }, [selectedStudentId]);

  const summary = attendance?.summary || initialSummary;
  const records = attendance?.records || [];

  function formatDate(value) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function formatTime(value) {
    if (!value) return "-";

    return String(value).slice(0, 5);
  }

  function formatDateTime(value) {
    if (!value) return "-";

    return new Date(value).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getAttendanceStatus(status) {
    const config = {
      present: {
        label: "Hadir",
        style: "bg-green-50 text-green-700",
      },
      late: {
        label: "Terlambat",
        style: "bg-amber-50 text-amber-700",
      },
      sick: {
        label: "Sakit",
        style: "bg-blue-50 text-blue-700",
      },
      permission: {
        label: "Izin",
        style: "bg-purple-50 text-purple-700",
      },
      absent: {
        label: "Alfa",
        style: "bg-red-50 text-red-700",
      },
    };

    return (
      config[status] || {
        label: status || "Tidak diketahui",
        style: "bg-gray-100 text-gray-600",
      }
    );
  }

  const statistics = [
    {
      label: "Total Sesi",
      value: summary.totalSessions,
      color: "text-[#35485E]",
    },
    {
      label: "Hadir",
      value: summary.present,
      color: "text-green-600",
    },
    {
      label: "Terlambat",
      value: summary.late,
      color: "text-amber-600",
    },
    {
      label: "Sakit",
      value: summary.sick,
      color: "text-blue-600",
    },
    {
      label: "Izin",
      value: summary.permission,
      color: "text-purple-600",
    },
    {
      label: "Alfa",
      value: summary.absent,
      color: "text-red-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-extrabold text-[#35485E]">
          Riwayat Kehadiran
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Pantau rekap dan riwayat kehadiran anak dalam kegiatan belajar.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* PILIH ANAK */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:max-w-md">
            <label className="mb-2 block text-sm font-semibold text-[#35485E]">
              Pilih Anak
            </label>

            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={loadingChildren || children.length === 0}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#70B8AE] disabled:bg-gray-50"
            >
              <option value="">
                {loadingChildren ? "Memuat daftar anak..." : "Pilih anak"}
              </option>

              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.fullName} ({child.studentCode || "-"})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              loadChildren();
              if (selectedStudentId) {
                loadAttendance(selectedStudentId);
              }
            }}
            disabled={loadingChildren || loadingAttendance}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </div>

        {!loadingChildren && children.length === 0 && (
          <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
            Belum ada anak yang terhubung dengan akun Anda.
          </p>
        )}
      </section>

      {/* RINGKASAN */}
      {selectedStudentId && (
        <>
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#35485E]">
                Ringkasan Kehadiran
              </h2>

              {attendance?.student && (
                <span className="text-sm text-gray-500">
                  {attendance.student.studentName}
                </span>
              )}
            </div>

            {loadingAttendance ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
                Memuat ringkasan kehadiran...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {statistics.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                    >
                      <p className="text-sm text-gray-500">{item.label}</p>

                      <p
                        className={`mt-2 text-3xl font-extrabold ${item.color}`}
                      >
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#35485E]">
                        Persentase Kehadiran
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Hadir dan terlambat dibandingkan total sesi tercatat
                      </p>
                    </div>

                    <p className="text-3xl font-extrabold text-[#4D9D92]">
                      {summary.attendancePercentage || 0}%
                    </p>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-[#70B8AE] transition-all"
                      style={{
                        width: `${Math.min(
                          Math.max(
                            Number(summary.attendancePercentage) || 0,
                            0,
                          ),
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </>
            )}
          </section>

          {/* RIWAYAT */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#35485E]">
              Riwayat Kehadiran
            </h2>

            {loadingAttendance ? (
              <p className="mt-5 text-sm text-gray-500">
                Memuat riwayat kehadiran...
              </p>
            ) : records.length === 0 ? (
              <p className="mt-5 rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">
                Belum ada catatan kehadiran untuk anak ini.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {records.map((record) => {
                  const status = getAttendanceStatus(record.attendanceStatus);

                  return (
                    <div
                      key={record.attendanceId}
                      className="rounded-xl border border-gray-100 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-[#35485E]">
                            {formatDate(record.sessionDate)}
                          </h3>

                          <p className="mt-1 text-xs text-gray-500">
                            {record.branchName || "Unit tidak tersedia"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${status.style}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-500">Jenis Sesi</p>
                          <p className="mt-1 text-sm font-semibold text-[#35485E]">
                            {record.sessionType || "-"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Waktu Belajar</p>
                          <p className="mt-1 text-sm font-semibold text-[#35485E]">
                            {formatTime(record.startTime)} -{" "}
                            {formatTime(record.endTime)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Check-in</p>
                          <p className="mt-1 text-sm font-semibold text-[#35485E]">
                            {formatDateTime(record.checkInAt)}
                          </p>
                        </div>

                        {record.checkOutAt && (
                          <div>
                            <p className="text-xs text-gray-500">Check-out</p>
                            <p className="mt-1 text-sm font-semibold text-[#35485E]">
                              {formatDateTime(record.checkOutAt)}
                            </p>
                          </div>
                        )}

                        {record.subjectName && (
                          <div>
                            <p className="text-xs text-gray-500">
                              Mata Pelajaran
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#35485E]">
                              {record.subjectName}
                            </p>
                          </div>
                        )}

                        {record.materialTitle && (
                          <div>
                            <p className="text-xs text-gray-500">Materi</p>
                            <p className="mt-1 text-sm font-semibold text-[#35485E]">
                              {record.materialTitle}
                            </p>
                          </div>
                        )}
                      </div>

                      {record.topic && (
                        <div className="mt-4 rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-bold text-[#35485E]">
                            Topik Pembelajaran
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {record.topic}
                          </p>
                        </div>
                      )}

                      {record.attendanceNote && (
                        <div className="mt-3 rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-bold text-[#35485E]">
                            Catatan Kehadiran
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {record.attendanceNote}
                          </p>
                        </div>
                      )}

                      {record.activityNotes && (
                        <div className="mt-3 rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-bold text-[#35485E]">
                            Catatan Pembelajaran
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {record.activityNotes}
                          </p>
                        </div>
                      )}

                      {record.followUp && (
                        <div className="mt-3 rounded-lg bg-blue-50 p-3">
                          <p className="text-xs font-bold text-blue-700">
                            Tindak Lanjut
                          </p>
                          <p className="mt-1 text-sm text-blue-600">
                            {record.followUp}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
