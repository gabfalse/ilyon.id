import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";

const WHATSAPP_NUMBER = "6285162651533";

function getWhatsAppLink() {
  const message =
    "Halo Ilyon Academy, saya tertarik untuk mengetahui informasi Program Mitra Ilyon Academy.";

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

const navLinks = [
  { label: "Beranda", to: "/mitra", end: true },
  { label: "Jenis Kemitraan", to: "/mitra#jenis" },
  { label: "FAQ", to: "/mitra/faq" },
];

export default function MitraNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E9ECEF] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
        {/* LOGO */}
        <Link to="/" className="flex shrink-0 items-center gap-1">
          <img
            src="/ilyon.png"
            alt="Ilyon Academy"
            className="h-15 w-15 object-contain"
          />

          <div className="leading-tight">
            <h1 className="text-lg font-extrabold tracking-tight text-foreground">
              Ilyon
              <span className="text-primary"> Academy</span>
            </h1>

            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
              LEARN • GROW • ACHIEVE
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm font-semibold transition-colors ${
                  isActive
                    ? "text-[#529F93]"
                    : "text-[#64748B] hover:text-[#35485E]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <a
          href={getWhatsAppLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-2 rounded-xl bg-[#35485E] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#529F93] md:inline-flex"
        >
          Ajukan Kemitraan
          <ArrowUpRight size={16} />
        </a>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg p-2 text-[#35485E] hover:bg-[#F1F3F5] md:hidden"
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#E9ECEF] bg-white px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-4">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="text-sm font-semibold text-[#35485E]"
              >
                {item.label}
              </Link>
            ))}

            <a
              href={getWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#35485E] px-5 py-3 text-sm font-bold text-white"
            >
              Ajukan Kemitraan
              <ArrowUpRight size={16} />
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
