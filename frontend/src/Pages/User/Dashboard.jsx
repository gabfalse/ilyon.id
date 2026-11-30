import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  UserRoundPlus,
  BookOpen,
  BriefcaseBusiness,
  RefreshCw,
  GraduationCap,
  Users,
  Sparkles,
  Building2,
  ClipboardList,
  CircleCheck,
  Info,
} from "lucide-react";

import { useAuth } from "../../Contexts/AuthContext";
import DashboardPublicService from "../../Services/DashboardPublicService";

// ==========================================
// QUICK LINKS
// ==========================================

const QUICK_LINKS = [
  {
    title: "Program Belajar",
    description:
      "Kenali berbagai program pembelajaran dan pilihan layanan belajar di Ilyon Academy.",
    path: "/programs",
    icon: BookOpen,
    iconColor: "text-[#529F93]",
    iconBg: "bg-[#EAF5F3]",
    label: "Jelajahi program",
  },
  {
    title: "Bergabung Bersama Ilyon",
    description:
      "Temukan kesempatan berkarier dan berkembang bersama tim Ilyon Academy.",
    path: "/recruitment",
    icon: BriefcaseBusiness,
    iconColor: "text-[#C18A2C]",
    iconBg: "bg-[#FFF5DF]",
    label: "Lihat kesempatan",
  },
];

// ==========================================
// STATISTIC CONFIG
// ==========================================

const STATISTIC_CONFIG = [
  {
    key: "students",
    title: "Siswa",
    description: "Siswa terdaftar",
    icon: Users,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  {
    key: "programs",
    title: "Program",
    description: "Kategori pembelajaran",
    icon: GraduationCap,
    iconColor: "text-cyan-600",
    iconBg: "bg-cyan-50",
  },
  {
    key: "offerings",
    title: "Program Offering",
    description: "Pilihan layanan belajar",
    icon: ClipboardList,
    iconColor: "text-pink-600",
    iconBg: "bg-pink-50",
  },
];

// ==========================================
// NUMBER FORMATTER
// ==========================================

const formatNumber = (value) =>
  new Intl.NumberFormat("id-ID").format(Number(value) || 0);

// ==========================================
// USER DASHBOARD
// ==========================================

export default function UserDashboard() {
  const { user } = useAuth();

  const userName = user?.fullName || "Pengguna Ilyon";

  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD STATISTICS
  // ==========================================

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await DashboardPublicService.getStatistics();

      setStatistics(result);
    } catch (err) {
      console.error("Dashboard statistics error:", err);

      setError(err.message || "Gagal mengambil statistik Ilyon Academy.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-8">
      {/* ====================================== */}
      {/* WELCOME BANNER + PRIMARY ACTIONS */}
      {/* ====================================== */}

      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#438F83] via-[#529F93] to-[#80C2B7] p-6 text-white shadow-sm sm:p-8 lg:p-10">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-xs font-bold tracking-wide text-white/90">
            <Sparkles size={14} />
            PORTAL PENGGUNA ILYON ACADEMY
          </div>

          <h1 className="mt-5 text-2xl font-extrabold leading-tight sm:text-3xl lg:text-4xl">
            Selamat datang, {userName}!
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-white/90 sm:text-base">
            Temukan program pembelajaran, kenali layanan kami, dan mulailah
            perjalanan pendidikan bersama Ilyon Academy.
          </p>

          {/* ACTION BUTTONS */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            {/* PRIMARY CTA */}
            <Link
              to="/user/pendaftaran-anak"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#438F83] shadow-lg transition duration-200 hover:-translate-y-0.5 hover:bg-[#F1F8F7] hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-white/30"
            >
              <UserRoundPlus size={19} />
              Daftarkan Anak
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>

            {/* SECONDARY CTA */}
            <Link
              to="/about"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition duration-200 hover:bg-white/20 focus:outline-none focus:ring-4 focus:ring-white/20"
            >
              <Building2 size={18} />
              Mengenal Ilyon Academy
            </Link>
          </div>

          {/* TUTUP CONTAINER KONTEN */}
        </div>

        {/* DECORATION */}
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[42px] border-white/10" />

        <div className="pointer-events-none absolute -bottom-28 right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

        <div className="pointer-events-none absolute right-12 top-12 hidden opacity-20 lg:block">
          <GraduationCap size={150} strokeWidth={1} />
        </div>
      </section>

      {/* ====================================== */}
      {/* STATISTICS */}
      {/* ====================================== */}

      <section>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5F3] text-[#529F93]">
                <Building2 size={19} />
              </div>

              <h2 className="text-xl font-bold text-[#35485E]">
                Ilyon Academy dalam Angka
              </h2>
            </div>

            <p className="mt-2 text-sm text-gray-500">
              Gambaran umum perkembangan dan layanan Ilyon Academy.
            </p>
          </div>

          <button
            type="button"
            onClick={loadStatistics}
            disabled={loading}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-[#70B8AE] hover:text-[#529F93] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Perbarui data
          </button>
        </div>

        {/* LOADING */}

        {loading && !statistics && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {STATISTIC_CONFIG.map((item) => (
              <div
                key={item.key}
                className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5"
              >
                <div className="h-11 w-11 rounded-xl bg-gray-100" />

                <div className="mt-5 h-3 w-20 rounded bg-gray-100" />

                <div className="mt-3 h-7 w-16 rounded bg-gray-100" />

                <div className="mt-3 h-3 w-24 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        )}

        {/* ERROR */}

        {error && !statistics && (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              Statistik belum dapat dimuat
            </p>

            <p className="mt-1 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={loadStatistics}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* STATISTIC CARDS */}

        {statistics && (
          <>
            {error && (
              <p className="mb-3 text-sm text-amber-600">
                Gagal memperbarui data. Menampilkan data terakhir yang berhasil
                dimuat.
              </p>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {STATISTIC_CONFIG.map((item) => {
                const data = statistics[item.key] || {};
                const Icon = item.icon;

                return (
                  <div
                    key={item.key}
                    className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#DCECE8] hover:shadow-md sm:p-6"
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconBg} ${item.iconColor}`}
                    >
                      <Icon size={23} strokeWidth={1.8} />
                    </div>

                    <p className="mt-5 text-sm font-semibold text-gray-500">
                      {item.title}
                    </p>

                    <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#35485E]">
                      {formatNumber(data.total)}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      {item.description}
                    </p>

                    <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">
                      <CircleCheck size={15} className="text-[#529F93]" />

                      <p className="text-xs text-gray-500">
                        Aktif:{" "}
                        <span className="font-bold text-[#529F93]">
                          {formatNumber(data.active)}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-xs text-gray-400">
              Statistik ditampilkan berdasarkan data agregat database Ilyon
              Academy.
            </p>
          </>
        )}
      </section>

      {/* ====================================== */}
      {/* QUICK LINKS */}
      {/* ====================================== */}

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#35485E]">
            Jelajahi Layanan Lainnya
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Temukan informasi program belajar dan kesempatan bergabung bersama
            Ilyon Academy.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#70B8AE] hover:shadow-lg sm:p-6"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconBg} ${item.iconColor}`}
                  >
                    <Icon size={23} strokeWidth={1.8} />
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-50 text-gray-400 transition group-hover:bg-[#EAF5F3] group-hover:text-[#529F93]">
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                </div>

                <h3 className="mt-5 font-bold text-[#35485E] transition group-hover:text-[#529F93]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {item.description}
                </p>

                <p className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#529F93]">
                  {item.label}
                  <ArrowRight size={15} />
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ====================================== */}
      {/* INFORMATION */}
      {/* ====================================== */}

      <section className="rounded-2xl border border-[#F1E7D2] bg-gradient-to-br from-[#FFF9EC] to-white p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CF] text-[#B78325]">
            <Info size={21} />
          </div>

          <div>
            <h2 className="font-bold text-[#35485E]">
              Satu akun untuk berbagai kebutuhan
            </h2>

            <p className="mt-2 text-sm leading-7 text-gray-600">
              Gunakan portal ini untuk mengenal layanan Ilyon, mendapatkan
              informasi pendaftaran siswa, serta menemukan kesempatan bergabung
              bersama tim Ilyon Academy sebagai tutor maupun staff.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
