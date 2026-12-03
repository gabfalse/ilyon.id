import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  GraduationCap,
  Handshake,
  Laptop,
  Megaphone,
  Package,
  Users,
  Network,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";

const partnerships = [
  {
    category: "PENDIDIKAN",
    title: "Mitra Cabang",
    description:
      "Bangun dan kelola unit layanan Ilyon Academy di wilayah Anda.",
    icon: Building2,
    slug: "cabang",
    available: false,
  },
  {
    category: "PENDIDIKAN",
    title: "Mitra Kelas",
    description:
      "Selenggarakan kelas pembelajaran Ilyon di lokasi yang Anda miliki.",
    icon: GraduationCap,
    slug: "kelas",
    available: true,
  },
  {
    category: "PENDIDIKAN",
    title: "Mitra Tutor",
    description:
      "Bergabung sebagai tenaga pengajar dalam ekosistem pendidikan Ilyon.",
    icon: Users,
    slug: "tutor",
    available: true,
  },
  {
    category: "PENDIDIKAN",
    title: "Mitra Institusi",
    description:
      "Jalin kerja sama pendidikan dengan sekolah dan lembaga lainnya.",
    icon: BookOpen,
    slug: "institusi",
    available: true,
  },
  {
    category: "PEMASARAN",
    title: "Mitra Referral",
    description:
      "Rekomendasikan layanan Ilyon dan dapatkan manfaat dari setiap referensi.",
    icon: Handshake,
    slug: "referral",
    available: false,
  },
  {
    category: "PEMASARAN",
    title: "Mitra Affiliate",
    description:
      "Promosikan produk dan layanan Ilyon melalui jaringan digital Anda.",
    icon: Megaphone,
    slug: "affiliate",
    available: false,
  },
  {
    category: "PRODUK",
    title: "Mitra Reseller",
    description: "Pasarkan produk pendidikan dan materi pembelajaran Ilyon.",
    icon: Package,
    slug: "reseller",
    available: false,
  },
  {
    category: "PRODUK",
    title: "Mitra Kurikulum",
    description:
      "Berkolaborasi dalam pengembangan dan distribusi materi pendidikan.",
    icon: Lightbulb,
    slug: "kurikulum",
    available: false,
  },
  {
    category: "TEKNOLOGI",
    title: "Mitra SaaS",
    description: "Manfaatkan teknologi manajemen bimbingan belajar dari Ilyon.",
    icon: Laptop,
    slug: "saas",
    available: false,
  },
  {
    category: "STRATEGIS",
    title: "Mitra Strategis",
    description:
      "Bangun kolaborasi jangka panjang untuk memperluas dampak pendidikan.",
    icon: Network,
    slug: "strategis",
    available: false,
  },
];

const benefits = [
  "Sistem kemitraan yang terstruktur",
  "Panduan operasional dan pendampingan",
  "Akses terhadap ekosistem Ilyon Academy",
  "Peluang berkembang bersama jaringan mitra",
];

const categories = [
  { icon: Building2, label: "Pendidikan" },
  { icon: Megaphone, label: "Pemasaran" },
  { icon: Package, label: "Produk" },
  { icon: Laptop, label: "Teknologi" },
  { icon: Network, label: "Strategis" },
];

export default function MitraHome() {
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 md:grid-cols-2 md:py-28 lg:px-8">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#70B8AE]/30 bg-[#70B8AE]/10 px-4 py-2 text-xs font-bold tracking-wider text-[#529F93]">
              <span className="h-2 w-2 rounded-full bg-[#529F93]" />
              ILYON ACADEMY PARTNERSHIP PROGRAM
            </div>

            <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-[#35485E] md:text-5xl lg:text-6xl">
              Tumbuh Bersama,
              <span className="block text-[#529F93]">
                Bangun Masa Depan Pendidikan.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-slate-500">
              Kami percaya pendidikan yang berkualitas membutuhkan kolaborasi.
              Bergabunglah dalam ekosistem Ilyon Academy dan ciptakan peluang
              pertumbuhan bersama.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#jenis"
                className="inline-flex items-center gap-2 rounded-xl bg-[#35485E] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#529F93]"
              >
                Jelajahi Kemitraan
                <ArrowRight size={18} />
              </a>

              <a
                href="https://wa.me/6285162651533?text=Halo%20Ilyon%20Academy%2C%20saya%20tertarik%20dengan%20Program%20Mitra."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-[#35485E] transition hover:border-[#529F93] hover:text-[#529F93]"
              >
                Hubungi Kami
                <ArrowUpRight size={18} />
              </a>
            </div>

            <div className="mt-12 flex flex-wrap gap-8 border-t border-slate-100 pt-7">
              <div>
                <p className="text-2xl font-extrabold text-[#35485E]">10</p>
                <p className="mt-1 text-xs text-slate-400">Jenis Kemitraan</p>
              </div>

              <div>
                <p className="text-2xl font-extrabold text-[#35485E]">5</p>
                <p className="mt-1 text-xs text-slate-400">
                  Kategori Kolaborasi
                </p>
              </div>

              <div>
                <p className="text-2xl font-extrabold text-[#35485E]">1</p>
                <p className="mt-1 text-xs text-slate-400">
                  Ekosistem Pendidikan
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-[#70B8AE]/10 blur-3xl" />

            <div className="relative rounded-[2rem] bg-[#35485E] p-8 text-white shadow-2xl md:p-12">
              <div className="mb-12 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-[#70B8AE]">
                    GROWING TOGETHER
                  </p>
                  <p className="mt-2 text-xl font-bold">
                    The Power of Partnership
                  </p>
                </div>

                <Handshake size={36} className="text-[#70B8AE]" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {categories.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/10 bg-white/5 p-6"
                    >
                      <Icon size={28} className="text-[#70B8AE]" />
                      <p className="mt-5 text-sm font-bold">{item.label}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl bg-[#70B8AE] p-6 text-[#35485E]">
                <p className="text-sm font-bold">Satu tujuan bersama</p>
                <p className="mt-2 text-2xl font-extrabold">
                  Memperluas Akses Pendidikan Berkualitas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="bg-[#FCFAF5] px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#529F93]">
              TENTANG PROGRAM
            </p>

            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#35485E] md:text-4xl">
              Lebih dari sekadar kerja sama.
              <span className="block text-[#529F93]">
                Ini tentang bertumbuh bersama.
              </span>
            </h2>
          </div>

          <div>
            <p className="text-base leading-8 text-slate-500">
              Program Mitra Ilyon Academy merupakan wadah kolaborasi bagi
              individu, tenaga pendidik, pelaku usaha, institusi, dan organisasi
              yang ingin mengambil bagian dalam pengembangan layanan pendidikan.
            </p>

            <p className="mt-4 text-base leading-8 text-slate-500">
              Setiap bentuk kemitraan memiliki peran, tanggung jawab, dan
              mekanisme kerja sama yang disesuaikan dengan karakteristik
              masing-masing mitra.
            </p>
          </div>
        </div>
      </section>

      {/* PARTNERSHIP TYPES */}
      <section id="jenis" className="bg-white px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#529F93]">
              PELUANG KOLABORASI
            </p>

            <h2 className="mt-4 text-3xl font-extrabold text-[#35485E] md:text-4xl">
              Temukan Bentuk Kemitraan yang Tepat
            </h2>

            <p className="mt-5 leading-7 text-slate-500">
              Pilih bentuk kolaborasi yang sesuai dengan kapasitas, keahlian,
              dan tujuan pengembangan Anda.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {partnerships.map((item, index) => {
              const Icon = item.icon;

              const cardContent = (
                <>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${
                        item.available
                          ? "bg-[#70B8AE]/10 text-[#529F93] group-hover:bg-[#529F93] group-hover:text-white"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      <Icon size={24} />
                    </div>

                    {item.available ? (
                      <span className="text-xs font-bold tracking-wider text-slate-400">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-extrabold tracking-wide text-amber-600">
                        SEGERA HADIR
                      </span>
                    )}
                  </div>

                  <p className="mt-7 text-[10px] font-extrabold tracking-[0.15em] text-[#529F93]">
                    {item.category}
                  </p>

                  <h3 className="mt-2 text-xl font-extrabold text-[#35485E]">
                    {item.title}
                  </h3>

                  <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>

                  <div
                    className={`mt-6 flex items-center gap-2 text-sm font-bold ${
                      item.available ? "text-[#529F93]" : "text-slate-400"
                    }`}
                  >
                    {item.available ? (
                      <>
                        Pelajari lebih lanjut
                        <ArrowRight
                          size={16}
                          className="transition group-hover:translate-x-1"
                        />
                      </>
                    ) : (
                      <>
                        Belum tersedia
                        <span>•</span>
                        Dalam persiapan
                      </>
                    )}
                  </div>
                </>
              );

              return item.available ? (
                <Link
                  to={`/mitra/${item.slug}`}
                  key={item.slug}
                  className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#70B8AE] hover:shadow-xl"
                >
                  {cardContent}
                </Link>
              ) : (
                <div
                  key={item.slug}
                  aria-disabled="true"
                  className="cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-50/70 p-7 opacity-75"
                >
                  {cardContent}
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-center text-sm text-slate-400">
            Beberapa program kemitraan masih dalam tahap persiapan dan akan
            tersedia secara bertahap.
          </p>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="bg-[#FCFAF5] px-5 py-24 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-14 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#529F93]">
              KEUNTUNGAN KEMITRAAN
            </p>

            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#35485E] md:text-4xl">
              Berkembang dengan dukungan ekosistem yang terarah.
            </h2>

            <p className="mt-5 leading-8 text-slate-500">
              Ilyon Academy berupaya membangun hubungan kemitraan yang
              profesional, transparan, dan berorientasi pada pertumbuhan jangka
              panjang.
            </p>
          </div>

          <div className="space-y-4">
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5"
              >
                <CheckCircle2
                  size={22}
                  className="mt-0.5 shrink-0 text-[#529F93]"
                />

                <p className="font-semibold text-[#35485E]">{benefit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-white px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-extrabold tracking-[0.2em] text-[#529F93]">
              LANGKAH KEMITRAAN
            </p>

            <h2 className="mt-4 text-3xl font-extrabold text-[#35485E] md:text-4xl">
              Bagaimana Cara Bergabung?
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-4">
            {[
              {
                number: "01",
                title: "Pilih Kemitraan",
                desc: "Tentukan jenis kemitraan yang sesuai dengan tujuan Anda.",
              },
              {
                number: "02",
                title: "Konsultasi",
                desc: "Hubungi tim Ilyon untuk mendapatkan informasi lebih lanjut.",
              },
              {
                number: "03",
                title: "Evaluasi",
                desc: "Diskusikan kebutuhan, kesiapan, dan mekanisme kerja sama.",
              },
              {
                number: "04",
                title: "Mulai Kolaborasi",
                desc: "Lanjutkan proses kerja sama sesuai kesepakatan bersama.",
              },
            ].map((step) => (
              <div key={step.number}>
                <p className="text-4xl font-extrabold text-[#70B8AE]">
                  {step.number}
                </p>

                <h3 className="mt-5 font-extrabold text-[#35485E]">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#35485E] px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="text-xs font-extrabold tracking-[0.2em] text-[#70B8AE]">
            LET'S GROW TOGETHER
          </p>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight text-white md:text-5xl">
            Punya visi yang sama?
            <span className="block text-[#70B8AE]">
              Mari bangun sesuatu bersama.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-white/65">
            Diskusikan peluang kemitraan Anda bersama tim Ilyon Academy. Kami
            siap membantu Anda menemukan bentuk kolaborasi yang tepat.
          </p>

          <a
            href="https://wa.me/6285162651533?text=Halo%20Ilyon%20Academy%2C%20saya%20ingin%20berdiskusi%20mengenai%20Program%20Mitra."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex items-center gap-3 rounded-xl bg-[#70B8AE] px-7 py-4 font-extrabold text-[#35485E] transition hover:bg-white"
          >
            Diskusikan Kemitraan
            <ArrowUpRight size={19} />
          </a>
        </div>
      </section>
    </div>
  );
}
