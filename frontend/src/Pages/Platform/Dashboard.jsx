import { useEffect, useState } from "react";
import { getPlatformDashboard } from "../../Services/PlatformService";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const response = await getPlatformDashboard();

        if (isMounted) {
          setStats(response.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Gagal memuat dashboard platform.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const summaryCards = [
    {
      label: "Total Organisasi",
      value: stats?.total_organizations ?? 0,
      description: `${stats?.active_organizations ?? 0} organisasi aktif`,
      icon: "▦",
    },
    {
      label: "Total Pengguna",
      value: stats?.total_users ?? 0,
      description: `${stats?.active_users ?? 0} pengguna aktif`,
      icon: "♙",
    },
    {
      label: "Membership Aktif",
      value: stats?.active_memberships ?? 0,
      description: "Keanggotaan organisasi aktif",
      icon: "▤",
    },
    {
      label: "Status Platform",
      value: "Aktif",
      description: "Sistem berjalan normal",
      icon: "✓",
    },
  ];

  return (
    <div className="space-y-8">
      {/* PAGE TITLE */}
      <div>
        <p className="text-sm font-semibold text-[#70B8AE]">
          PLATFORM OVERVIEW
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#35485E] sm:text-3xl">
          Dashboard Platform
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Selamat datang di pusat pengelolaan Ilyon Platform.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-500">
                {card.label}
              </p>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF7F5] text-xl text-[#529F93]">
                {card.icon}
              </div>
            </div>

            <h2 className="mt-4 text-3xl font-extrabold text-[#35485E]">
              {loading ? "..." : card.value}
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              {loading ? "Memuat data..." : card.description}
            </p>
          </div>
        ))}
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm xl:col-span-2">
          <h2 className="text-lg font-bold text-[#35485E]">
            Aktivitas Platform
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Ringkasan aktivitas terbaru seluruh organisasi.
          </p>

          <div className="flex min-h-48 flex-col items-center justify-center text-center">
            <div className="text-4xl text-gray-300">▤</div>
            <p className="mt-3 text-sm font-semibold text-gray-500">
              Belum ada aktivitas
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Aktivitas platform akan ditampilkan di sini.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#35485E]">
            Informasi Platform
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <p className="text-xs text-gray-400">Nama Platform</p>
              <p className="mt-1 text-sm font-bold text-[#35485E]">
                Ilyon Platform
              </p>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-400">Jenis Sistem</p>
              <p className="mt-1 text-sm font-bold text-[#35485E]">
                Multi-Organization SaaS
              </p>
            </div>

            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-400">Status Sistem</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-bold text-[#529F93]">
                <span className="h-2 w-2 rounded-full bg-[#529F93]" />
                Operasional
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
