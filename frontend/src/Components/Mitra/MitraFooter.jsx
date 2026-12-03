import { Link } from "react-router-dom";
import { ArrowUpRight, Camera, MessageCircle } from "lucide-react";

const WHATSAPP_NUMBER = "6285162651533";

const partnershipLinks = [
  { label: "Mitra Cabang", to: "/mitra/cabang" },
  { label: "Mitra Kelas", to: "/mitra/kelas" },
  { label: "Mitra Tutor", to: "/mitra/tutor" },
  { label: "Mitra Institusi", to: "/mitra/institusi" },
  { label: "Mitra Referral", to: "/mitra/referral" },
  { label: "Mitra Affiliate", to: "/mitra/affiliate" },
  { label: "Mitra Reseller", to: "/mitra/reseller" },
  { label: "Mitra Kurikulum", to: "/mitra/kurikulum" },
  { label: "Mitra SaaS", to: "/mitra/saas" },
  { label: "Mitra Strategis", to: "/mitra/strategis" },
];

export default function MitraFooter() {
  const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Halo Ilyon Academy, saya ingin bertanya mengenai Program Mitra.",
  )}`;

  return (
    <footer className="bg-[#35485E] text-white">
      <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <p className="text-xl font-extrabold tracking-tight">
              ILYON ACADEMY
            </p>
            <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-[#70B8AE]">
              PARTNERSHIP PROGRAM
            </p>

            <p className="mt-6 max-w-md text-sm leading-7 text-white/65">
              Bersama membangun ekosistem pendidikan yang lebih luas melalui
              kolaborasi, inovasi, dan kesempatan berkembang bersama Ilyon
              Academy.
            </p>

            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#70B8AE] px-5 py-3 text-sm font-bold text-[#35485E] transition hover:bg-white"
            >
              Hubungi Tim Kemitraan
              <ArrowUpRight size={16} />
            </a>
          </div>

          <div>
            <h3 className="text-sm font-bold">Navigasi</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-white/65">
              <Link to="/mitra" className="hover:text-white">
                Beranda
              </Link>
              <Link to="/mitra/faq" className="hover:text-white">
                Pertanyaan Umum
              </Link>
              <Link to="/" className="hover:text-white">
                Website Ilyon Academy
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Jenis Kemitraan</h3>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-white/65">
              {partnershipLinks.map((item) => (
                <Link key={item.to} to={item.to} className="hover:text-white">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-4 border-t border-white/15 pt-7 text-xs text-white/45 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Ilyon Academy. All rights reserved.
          </p>
          <p>Growing Together Through Education.</p>
        </div>
      </div>
    </footer>
  );
}
