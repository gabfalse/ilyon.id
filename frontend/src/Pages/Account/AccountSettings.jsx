import { useAuth } from "../../Contexts/AuthContext";

export default function AccountSettings() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-[#35485E]">Pengaturan Akun</h1>

        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Kelola dan lihat informasi akun Ilyon Academy Anda.
        </p>
      </div>

      {/* ACCOUNT INFORMATION */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5F3] text-xl font-bold text-[#529F93]">
            {(user?.fullName || "U").charAt(0).toUpperCase()}
          </div>

          <div>
            <h2 className="text-lg font-bold text-[#35485E]">Informasi Akun</h2>

            <p className="text-sm text-gray-500">
              Identitas pengguna Ilyon Academy.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 border-t border-gray-100 pt-5">
          <div>
            <p className="text-xs font-medium text-gray-400">Nama Pengguna</p>

            <p className="mt-1 font-semibold text-[#35485E]">
              {user?.fullName || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">Email</p>

            <p className="mt-1 font-semibold text-[#35485E]">
              {user?.email || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">Nomor Telepon</p>

            <p className="mt-1 font-semibold text-[#35485E]">
              {user?.phone || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">Status Akun</p>

            <span className="mt-2 inline-flex rounded-full bg-[#EAF5F3] px-3 py-1 text-sm font-semibold text-[#529F93]">
              Pengguna Aktif
            </span>
          </div>
        </div>
      </section>

      {/* ACCOUNT ACCESS INFORMATION */}
      <section className="rounded-2xl border border-[#DCEDE9] bg-[#F5F9F8] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#529F93]">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          </div>

          <div>
            <h2 className="font-bold text-[#35485E]">
              Akses Layanan Ilyon Academy
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Satu akun pengguna dapat digunakan untuk mengakses berbagai
              layanan Ilyon Academy, termasuk melihat program belajar,
              mendaftarkan anak, mengelola data anak, dan melihat riwayat
              kehadiran.
            </p>

            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Hubungan orang tua dan anak dikelola melalui data anak yang
              terhubung dengan akun Anda, tanpa perlu mengganti mode akun.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
