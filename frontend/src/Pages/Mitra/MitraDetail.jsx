import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { mitraData } from "../../Data/mitraData";

const WHATSAPP_NUMBER = "6285162651533";

function Section({ title, description, items }) {
  if (!items?.length) return null;

  return (
    <section className="py-10">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-[#35485E]">{title}</h2>
        {description && <p className="mt-2 text-slate-500">{description}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item, index) => {
          const heading = typeof item === "string" ? item : item.name;
          const detail = typeof item === "string" ? null : item.detail;

          return (
            <div
              key={index}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={20}
                  className="mt-1 shrink-0 text-[#529F93]"
                />
                <div>
                  <h3 className="font-bold text-[#35485E]">{heading}</h3>
                  {detail && (
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {detail}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function MitraDetail() {
  const { slug } = useParams();
  const mitra = mitraData[slug];

  if (!mitra) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
        <h1 className="text-3xl font-extrabold text-[#35485E]">
          Program Tidak Ditemukan
        </h1>
        <p className="mt-3 text-slate-500">
          Halaman kemitraan yang kamu cari tidak tersedia.
        </p>
        <Link
          to="/mitra"
          className="mt-6 rounded-xl bg-[#529F93] px-6 py-3 font-bold text-white transition hover:bg-[#438b80]"
        >
          Kembali ke Program Mitra
        </Link>
      </div>
    );
  }

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    mitra.ctaMessage,
  )}`;

  return (
    <main className="bg-[#FCFAF5]">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#35485E] px-5 py-24 text-white">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/mitra"
            className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Semua Program Kemitraan
          </Link>

          <div className="max-w-3xl">
            <p className="font-bold uppercase tracking-[0.2em] text-[#70B8AE]">
              {mitra.category}
            </p>

            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              {mitra.headline}
            </h1>

            <p className="mt-6 text-lg leading-8 text-white/75">
              {mitra.description}
            </p>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#70B8AE] px-7 py-4 font-bold text-[#35485E] transition hover:bg-white"
            >
              <MessageCircle size={20} />
              Konsultasi Kemitraan
              <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <p className="font-bold text-[#529F93]">TENTANG PROGRAM</p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#35485E]">
              Tujuan Kemitraan
            </h2>
            <p className="mt-4 leading-8 text-slate-600">{mitra.purpose}</p>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-sm">
            <p className="font-bold text-[#529F93]">SIAPA YANG COCOK?</p>
            <h2 className="mt-3 text-2xl font-extrabold text-[#35485E]">
              Mitra Ideal
            </h2>
            <ul className="mt-5 space-y-3">
              {mitra.idealFor?.map((item, index) => (
                <li key={index} className="flex gap-3 text-slate-600">
                  <CheckCircle2
                    size={19}
                    className="mt-1 shrink-0 text-[#529F93]"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CONTRIBUTION */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-2">
          <div className="rounded-3xl bg-[#FCFAF5] p-8">
            <p className="font-bold text-[#529F93]">KONTRIBUSI MITRA</p>
            <h2 className="mt-3 text-2xl font-extrabold text-[#35485E]">
              Apa yang Disiapkan Mitra?
            </h2>
            <ul className="mt-6 space-y-4">
              {mitra.partnerContribution?.map((item, index) => (
                <li key={index} className="flex gap-3 text-slate-600">
                  <CheckCircle2
                    size={19}
                    className="mt-1 shrink-0 text-[#529F93]"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-[#35485E] p-8 text-white">
            <p className="font-bold text-[#70B8AE]">DUKUNGAN ILYON</p>
            <h2 className="mt-3 text-2xl font-extrabold">
              Apa yang Disediakan Ilyon?
            </h2>
            <ul className="mt-6 space-y-4">
              {mitra.ilyonSupport?.map((item, index) => (
                <li key={index} className="flex gap-3 text-white/80">
                  <CheckCircle2
                    size={19}
                    className="mt-1 shrink-0 text-[#70B8AE]"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* RIGHTS AND OBLIGATIONS */}
      <div className="mx-auto max-w-7xl px-5 py-10">
        <Section
          title="Hak Mitra"
          description="Hal-hal yang dapat diperoleh mitra selama kerja sama berjalan."
          items={mitra.rights}
        />

        <div className="border-t border-slate-200" />

        <Section
          title="Kewajiban Mitra"
          description="Tanggung jawab yang perlu dijalankan untuk menjaga kualitas kerja sama."
          items={mitra.obligations}
        />

        <div className="border-t border-slate-200" />

        <Section
          title="Skema Kerja Sama"
          description="Mekanisme kerja sama akan disesuaikan dengan jenis kemitraan dan kesepakatan tertulis."
          items={mitra.revenueModels}
        />

        <div className="border-t border-slate-200" />

        <Section
          title="Persyaratan Bergabung"
          description="Persyaratan awal yang perlu dipersiapkan calon mitra."
          items={mitra.requirements}
        />
      </div>

      {/* WORKFLOW */}
      <section className="bg-white px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="font-bold text-[#529F93]">TAHAPAN KERJA SAMA</p>
          <h2 className="mt-3 text-3xl font-extrabold text-[#35485E]">
            Bagaimana Cara Bergabung?
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {mitra.workflow?.map((step, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200 p-6"
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-[#70B8AE]/20 font-extrabold text-[#529F93]">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <h3 className="mt-5 font-bold text-[#35485E]">
                  {typeof step === "string" ? step : step.name}
                </h3>
                {typeof step !== "string" && step.detail && (
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {step.detail}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#FCFAF5] px-5 py-20">
        <div className="mx-auto max-w-4xl rounded-3xl bg-[#35485E] px-7 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-extrabold">
            Tertarik Menjadi {mitra.name}?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-white/70">
            Hubungi tim Ilyon Academy untuk berdiskusi mengenai peluang,
            persyaratan, dan mekanisme kemitraan.
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#70B8AE] px-7 py-4 font-bold text-[#35485E] transition hover:bg-white"
          >
            <MessageCircle size={20} />
            Hubungi Tim Kemitraan
            <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  );
}
