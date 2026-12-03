import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../Contexts/AuthContext";

const PLATFORM_MENU = [
  { label: "Dashboard", path: "/platform/dashboard", icon: "⌂" },
  { label: "Organisasi", path: "/platform/organizations", icon: "▦" },
  { label: "Pengguna Platform", path: "/platform/users", icon: "♙" },
  { label: "Langganan", path: "/platform/subscriptions", icon: "▤" },
  { label: "Pengaturan Platform", path: "/platform/settings", icon: "⚙" },
];

export default function PlatformLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await logout();
      navigate("/auth/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message || "Gagal logout.");
    } finally {
      setLoggingOut(false);
    }
  };

  const userName = user?.fullName || "Administrator Platform";
  const userEmail = user?.email || user?.phone || "-";

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#35485E]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-[260px]
          flex-col border-r border-gray-100 bg-white
          transition-transform duration-300
          lg:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* BRAND */}
        <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#35485E]">
              Ilyon<span className="text-[#70B8AE]"> Platform</span>
            </h1>
            <p className="text-xs text-gray-400">Platform Management System</p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
            aria-label="Tutup sidebar"
          >
            ✕
          </button>
        </div>

        {/* ROLE INFO */}
        <div className="mx-4 mt-5 rounded-xl bg-[#EEF2F7] p-3">
          <p className="text-xs text-gray-500">Anda masuk sebagai</p>
          <p className="mt-1 font-bold text-[#35485E]">
            Platform Administrator
          </p>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-gray-400">
            Menu Platform
          </p>

          {PLATFORM_MENU.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-[#35485E] text-white shadow-sm"
                    : "text-gray-500 hover:bg-[#EEF2F7] hover:text-[#35485E]"
                }`
              }
            >
              <span className="w-5 text-center text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* PROFILE & LOGOUT */}
        <div className="border-t border-gray-100 p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2F7] font-bold text-[#35485E]">
              PA
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{userName}</p>
              <p className="truncate text-xs text-gray-400">{userEmail}</p>
            </div>
          </div>

          {logoutError && (
            <p className="mb-2 text-xs text-red-500">{logoutError}</p>
          )}

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 px-3 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
          >
            {loggingOut ? "Sedang keluar..." : "↪ Keluar"}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-100 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-xl hover:bg-gray-100 lg:hidden"
              aria-label="Buka sidebar"
            >
              ☰
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#35485E]">
                Ilyon Platform
              </p>
              <p className="truncate text-xs text-gray-400">
                Platform Administration
              </p>
            </div>
          </div>

          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold">{userName}</p>
            <p className="text-xs text-gray-400">Platform Administrator</p>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
