import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "Apa itu Program Mitra Ilyon Academy?",
    answer:
      "Program Mitra Ilyon Academy adalah program kolaborasi bagi individu, tenaga pendidik, pelaku usaha, institusi, dan organisasi untuk bersama-sama mengembangkan layanan pendidikan.",
  },
  {
    question: "Siapa saja yang bisa bergabung?",
    answer:
      "Program ini terbuka bagi individu maupun organisasi yang memiliki minat dan kesiapan untuk berkolaborasi sesuai jenis kemitraan yang tersedia.",
  },
  {
    question: "Apakah semua kemitraan membutuhkan biaya?",
    answer:
      "Setiap jenis kemitraan memiliki mekanisme dan ketentuan yang berbeda. Silakan hubungi tim Ilyon Academy untuk mendapatkan informasi sesuai jenis kemitraan yang diminati.",
  },
  {
    question: "Bagaimana cara mendaftar menjadi mitra?",
    answer:
      "Kamu dapat menghubungi tim Ilyon Academy melalui WhatsApp. Tim kami akan membantu menjelaskan persyaratan dan tahapan kerja sama.",
  },
  {
    question: "Apakah mitra mendapatkan pelatihan?",
    answer:
      "Bentuk pendampingan dan pelatihan menyesuaikan jenis kemitraan serta kesepakatan kerja sama yang berlaku.",
  },
  {
    question: "Apakah saya bisa memilih lebih dari satu jenis kemitraan?",
    answer:
      "Bisa dibicarakan bersama tim Ilyon Academy. Kesesuaian kombinasi kemitraan akan dievaluasi berdasarkan kebutuhan dan kemampuan masing-masing pihak.",
  },
];

export default function MitraFAQ() {
  const [activeIndex, setActiveIndex] = useState(null);

  return (
    <section className="min-h-screen bg-[#FCFAF5] px-5 py-20">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="text-xs font-extrabold tracking-[0.2em] text-[#529F93]">
            PUSAT INFORMASI
          </p>

          <h1 className="mt-4 text-3xl font-extrabold text-[#35485E] md:text-5xl">
            Pertanyaan Umum
          </h1>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-500">
            Temukan jawaban atas pertanyaan seputar Program Mitra Ilyon Academy.
          </p>
        </div>

        <div className="mt-14 space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = activeIndex === index;

            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-5 p-6 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-bold text-[#35485E]">
                    {faq.question}
                  </span>

                  <ChevronDown
                    size={20}
                    className={`shrink-0 text-[#529F93] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 px-6 py-5">
                    <p className="text-sm leading-7 text-slate-500">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl bg-[#35485E] p-8 text-center">
          <h2 className="text-xl font-extrabold text-white">
            Masih punya pertanyaan?
          </h2>

          <p className="mt-3 text-sm text-white/65">
            Hubungi tim Ilyon Academy untuk konsultasi lebih lanjut.
          </p>

          <a
            href="https://wa.me/6285162651533?text=Halo%20Ilyon%20Academy%2C%20saya%20ingin%20bertanya%20mengenai%20Program%20Mitra."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex rounded-xl bg-[#70B8AE] px-6 py-3 font-bold text-[#35485E]"
          >
            Hubungi Kami
          </a>
        </div>
      </div>
    </section>
  );
}
