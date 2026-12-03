import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Heart,
  House,
  Layers3,
  Lightbulb,
  MapPin,
  Monitor,
  Shapes,
  Sparkles,
  Users,
  UsersRound,
  UserRoundPlus,
  Building2,
  Target,
  Compass,
} from "lucide-react";

import DashboardPublicService from "../../Services/DashboardPublicService";
import PublicProgramsSection from "../../Components/PublicProgramsSection";

// ==========================================
// STATISTICS
// ==========================================

const STATISTICS = [
  { key: "students", label: "Siswa Terdaftar", icon: Users },
  { key: "programs", label: "Program Belajar", icon: BookOpen },
  { key: "offerings", label: "Pilihan Layanan", icon: Layers3 },
];

// ==========================================
// MAIN DESTINATIONS
// ==========================================

const MAIN_DESTINATIONS = [
  {
    number: "01",
    title: "Daftar Siswa",
    description:
      "Mulai perjalanan belajar anak dengan membuat akun dan melanjutkan proses pendaftaran di Ilyon Academy.",
    detail: "Untuk orang tua dan wali",
    icon: UserRoundPlus,
    iconStyle: "bg-[#EAF5F3] text-[#529F93]",
    accent: "#529F93",
    to: "/auth/register",
  },
  {
    number: "02",
    title: "Program Belajar",
    description:
      "Temukan berbagai program pendidikan dan pendampingan belajar sesuai kebutuhan peserta didik.",
    detail: "Jelajahi layanan pembelajaran",
    icon: BookOpen,
    iconStyle: "bg-[#EEF1FA] text-[#6578AE]",
    accent: "#6578AE",
    to: "/programs",
  },
  {
    number: "03",
    title: "Kemitraan",
    description:
      "Kenali peluang untuk berkembang dan berkontribusi bersama Ilyon Academy melalui program kemitraan.",
    detail: "Untuk calon mitra",
    icon: BriefcaseBusiness,
    iconStyle: "bg-[#F3EDF7] text-[#9274A8]",
    accent: "#9274A8",
    to: "/mitra",
  },
];

// ==========================================
// PROFILE HIGHLIGHTS
// ==========================================

const PROFILE_HIGHLIGHTS = [
  {
    icon: Building2,
    title: "Lembaga Pembelajaran",
    description:
      "Menyediakan layanan pendidikan dan pendampingan belajar bagi peserta didik.",
  },
  {
    icon: Target,
    title: "Berorientasi pada Kebutuhan",
    description:
      "Menghadirkan pilihan pembelajaran yang memperhatikan kebutuhan belajar.",
  },
  {
    icon: Compass,
    title: "Terus Berkembang",
    description:
      "Membangun ekosistem pendidikan melalui pengembangan program dan layanan.",
  },
];

// ==========================================
// ADVANTAGES
// ==========================================

const ADVANTAGES = [
  {
    number: "01",
    icon: Lightbulb,
    title: "Pembelajaran Terarah",
    description:
      "Pembelajaran disusun dengan memperhatikan kebutuhan dan tahap perkembangan peserta didik.",
  },
  {
    number: "02",
    icon: House,
    title: "Metode Fleksibel",
    description:
      "Pilihan pembelajaran online, onsite, dan home visit sesuai layanan yang tersedia.",
  },
  {
    number: "03",
    icon: UsersRound,
    title: "Pendampingan Belajar",
    description:
      "Tutor dan tim berperan dalam mendampingi proses pembelajaran peserta didik.",
  },
  {
    number: "04",
    icon: Heart,
    title: "Beragam Program",
    description:
      "Berbagai kategori pembelajaran untuk mendukung kebutuhan belajar.",
  },
];

// ==========================================
// LEARNING METHODS
// ==========================================

const LEARNING_METHODS = [
  {
    title: "Online",
    subtitle: "Belajar dari mana saja",
    icon: Monitor,
    description:
      "Pembelajaran melalui media digital untuk memberikan fleksibilitas tempat belajar.",
  },
  {
    title: "Onsite",
    subtitle: "Belajar di lokasi",
    icon: MapPin,
    description:
      "Pembelajaran secara langsung di lokasi cabang atau unit Ilyon Academy.",
  },
  {
    title: "Home Visit",
    subtitle: "Belajar di rumah",
    icon: House,
    description:
      "Pilihan pembelajaran dengan kunjungan tutor ke lokasi peserta didik.",
  },
];

// ==========================================
// HELPERS
// ==========================================

const formatNumber = (value) =>
  new Intl.NumberFormat("id-ID").format(Number(value) || 0);

// ==========================================
// HOMEPAGE
// ==========================================

export default function Home() {
  const [statistics, setStatistics] = useState(null);
  const [statisticsLoading, setStatisticsLoading] = useState(true);

  const loadStatistics = useCallback(async () => {
    try {
      setStatisticsLoading(true);
      const result = await DashboardPublicService.getStatistics();
      setStatistics(result);
    } catch (error) {
      console.error("Gagal mengambil statistik homepage:", error);
    } finally {
      setStatisticsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  return (
    <main className="overflow-hidden bg-white text-[#35485E]">
      {/* ====================================== */}
      {/* HERO */}
      {/* ====================================== */}

      <section className="relative flex min-h-[570px] items-center justify-center overflow-hidden bg-[#FCFAF5] px-5 py-24 sm:min-h-[650px]">
        <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#70B8AE]/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#F2BD4B]/10 blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#529F93]/20 bg-white/80 px-4 py-2 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#529F93]" />
            <span className="text-[10px] font-bold tracking-[0.2em] text-[#529F93] sm:text-xs">
              RUANG BELAJAR UNTUK BERTUMBUH
            </span>
          </div>

          <h1
            className="text-5xl font-extrabold leading-[1.05] tracking-tight text-[#35485E] sm:text-7xl md:text-8xl"
            style={{ fontFamily: "'Baloo 2', 'Nunito Sans', sans-serif" }}
          >
            ILYON
            <span className="block text-[#529F93]">ACADEMY</span>
          </h1>

          <div className="mx-auto mt-7 h-1.5 w-16 rounded-full bg-[#F2BD4B]" />

          <p className="mx-auto mt-7 max-w-2xl text-sm leading-8 text-[#64748B] sm:text-lg sm:leading-9">
            Lembaga pembelajaran yang menghadirkan berbagai program pendidikan
            dan pendampingan belajar untuk mendukung kebutuhan serta
            perkembangan peserta didik.
          </p>
        </div>
      </section>

      {/* ====================================== */}
      {/* MAIN DESTINATIONS */}
      {/* ====================================== */}

      <section
        id="pilih-kebutuhan"
        className="scroll-mt-24 px-5 py-16 sm:px-6 sm:py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#529F93]">
              MULAI DARI SINI
            </p>

            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Apa yang Kamu Cari?
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-500 sm:text-base">
              Pilih kebutuhanmu untuk menemukan informasi dan layanan yang tepat
              di Ilyon Academy.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {MAIN_DESTINATIONS.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.number}
                  to={item.to}
                  className="group relative flex min-h-[290px] flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl sm:p-8"
                >
                  <div
                    className="absolute right-0 top-0 h-32 w-32 rounded-bl-full opacity-[0.07] transition duration-300 group-hover:scale-125"
                    style={{ backgroundColor: item.accent }}
                  />

                  <div className="relative flex items-center justify-between">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.iconStyle}`}
                    >
                      <Icon size={26} strokeWidth={1.8} />
                    </div>

                    <span className="text-sm font-extrabold tracking-widest text-gray-200">
                      {item.number}
                    </span>
                  </div>

                  <div className="relative mt-7 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#529F93]">
                      {item.detail}
                    </p>

                    <h3 className="mt-2 text-xl font-extrabold sm:text-2xl">
                      {item.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-gray-500">
                      {item.description}
                    </p>
                  </div>

                  <div
                    className="relative mt-7 flex items-center justify-between border-t border-gray-100 pt-5 text-sm font-bold"
                    style={{ color: item.accent }}
                  >
                    <span>Selengkapnya</span>
                    <ArrowRight
                      size={19}
                      className="transition duration-300 group-hover:translate-x-2"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-[#DCECE8] bg-[#F5FAF8] p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#529F93] shadow-sm">
              <UserRoundPlus size={21} />
            </div>

            <div>
              <h3 className="text-sm font-bold">
                Informasi pendaftaran peserta didik
              </h3>
              <p className="mt-1 text-xs leading-6 text-gray-500 sm:text-sm">
                Orang tua dapat membuat akun terlebih dahulu, untuk mendaftarkan
                anak.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* PROFILE LEMBAGA */}
      {/* ====================================== */}

      <section className="bg-[#FCFAF5] px-5 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#529F93]">
              TENTANG KAMI
            </p>

            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              Setiap Anak Memiliki
              <span className="block text-[#529F93]">
                Cara Belajar yang Berbeda.
              </span>
            </h2>

            <p className="mt-6 text-sm leading-8 text-gray-600 sm:text-base">
              Ilyon Academy merupakan lembaga pembelajaran yang menghadirkan
              berbagai program pendidikan dan pendampingan belajar. Kami percaya
              bahwa setiap peserta didik memiliki kebutuhan, kemampuan, dan
              perjalanan belajar yang berbeda.
            </p>

            <p className="mt-4 text-sm leading-8 text-gray-600 sm:text-base">
              Melalui pilihan program dan metode pembelajaran, Ilyon Academy
              berupaya menyediakan lingkungan belajar yang mendukung proses
              perkembangan peserta didik.
            </p>

            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#35485E] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#529F93]"
            >
              Kenali Ilyon Academy
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {PROFILE_HIGHLIGHTS.map((item, index) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className={`rounded-3xl border border-white bg-white p-6 shadow-sm ${
                    index === 1 ? "sm:translate-y-8" : ""
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF5F3] text-[#529F93]">
                    <Icon size={23} />
                  </div>

                  <h3 className="mt-5 font-extrabold">{item.title}</h3>

                  <p className="mt-2 text-xs leading-7 text-gray-500 sm:text-sm">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* STATISTICS */}
      {/* ====================================== */}

      <section className="px-5 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-3xl bg-[#35485E] px-6 py-10 text-white sm:px-10 sm:py-12">
            <div className="text-center">
              <p className="text-xs font-bold tracking-[0.2em] text-[#9BD2CA]">
                ILYON ACADEMY
              </p>

              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Ilyon dalam Angka
              </h2>

              <p className="mt-3 text-xs text-white/60 sm:text-sm">
                Gambaran layanan dan sumber daya Ilyon Academy.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-5">
              {STATISTICS.map((item) => {
                const Icon = item.icon;
                const value = statistics?.[item.key]?.total;

                return (
                  <div key={item.key} className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#9BD2CA]">
                      <Icon size={23} />
                    </div>

                    <p className="mt-4 text-3xl font-extrabold tabular-nums sm:text-4xl">
                      {statisticsLoading && !statistics
                        ? "..."
                        : statistics
                          ? formatNumber(value)
                          : "-"}
                    </p>

                    <p className="mt-2 text-xs font-medium text-white/60 sm:text-sm">
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* PUBLIC PROGRAMS */}
      {/* ====================================== */}

      <PublicProgramsSection />

      {/* ====================================== */}
      {/* ADVANTAGES */}
      {/* ====================================== */}

      <section className="bg-[#F2F8F6] px-5 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#529F93]">
              MENGAPA ILYON ACADEMY
            </p>

            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              Mendukung Perjalanan Belajar
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-500">
              Pilihan dan dukungan pembelajaran untuk membantu peserta didik
              menjalani proses belajar.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ADVANTAGES.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.number}
                  className="rounded-3xl border border-white bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF5F3] text-[#529F93]">
                      <Icon size={23} />
                    </div>

                    <span className="text-sm font-extrabold text-[#B9DCD6]">
                      {item.number}
                    </span>
                  </div>

                  <h3 className="mt-6 font-extrabold">{item.title}</h3>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* LEARNING METHODS */}
      {/* ====================================== */}

      <section className="px-5 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#529F93]">
              METODE PEMBELAJARAN
            </p>

            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              Belajar dengan Cara yang Sesuai
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-500">
              Kenali pilihan metode pembelajaran yang tersedia di Ilyon Academy.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {LEARNING_METHODS.map((method) => {
              const Icon = method.icon;

              return (
                <div
                  key={method.title}
                  className="rounded-3xl border border-gray-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5F3] text-[#529F93]">
                    <Icon size={25} />
                  </div>

                  <h3 className="mt-6 text-xl font-extrabold">
                    {method.title}
                  </h3>

                  <p className="mt-1 text-sm font-bold text-[#529F93]">
                    {method.subtitle}
                  </p>

                  <p className="mt-4 text-sm leading-7 text-gray-500">
                    {method.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* CONTACT CTA */}
      {/* ====================================== */}

      <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#35485E] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-64 w-64 rounded-full bg-[#70B8AE]/10" />

          <div className="relative mx-auto max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] text-[#9BD2CA]">
              TERHUBUNG DENGAN KAMI
            </p>

            <h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">
              Ada yang Ingin Kamu Tanyakan?
            </h2>

            <p className="mt-4 text-sm leading-7 text-white/70 sm:text-base">
              Hubungi tim Ilyon Academy untuk mendapatkan informasi lebih lanjut
              mengenai layanan dan kegiatan pembelajaran.
            </p>

            <Link
              to="/contact"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#70B8AE] px-8 py-3.5 text-sm font-extrabold text-[#26394D] transition hover:bg-[#8BCBC2]"
            >
              Hubungi Ilyon
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
