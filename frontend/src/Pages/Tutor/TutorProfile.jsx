import { useCallback, useEffect, useState } from "react";
import { getMyTutorProfile } from "../../Services/TutorService";

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
};

const formatExperience = (value) => {
  if (value === null || value === undefined || value === "") return "-";

  const years = Number(value);
  if (Number.isNaN(years)) return "-";

  return `${years} tahun`;
};

const statusConfig = {
  active: {
    label: "Aktif",
    className: "bg-emerald-50 text-emerald-700",
  },
  inactive: {
    label: "Tidak Aktif",
    className: "bg-gray-100 text-gray-600",
  },
  resigned: {
    label: "Mengundurkan Diri",
    className: "bg-rose-50 text-rose-700",
  },
  on_leave: {
    label: "Cuti",
    className: "bg-amber-50 text-amber-700",
  },
};

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-700">
        {value || "-"}
      </p>
    </div>
  );
}

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-[#EAECE8] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-bold text-[#35485E]">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-slate-400">{description}</p>
        )}
      </div>

      {children}
    </section>
  );
}

function TutorProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyTutorProfile();

      // Mendukung respons API berbentuk { data: {...} }
      // maupun objek profil secara langsung.
      const result = response?.data ?? response;

      setProfile(result?.data ?? result);
    } catch (err) {
      console.error("Gagal mengambil profil tutor:", err);
      setError(err?.message || "Terjadi kesalahan saat mengambil data profil.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DCECE8] border-t-[#529F93]" />
          <p className="mt-4 text-sm text-slate-500">Memuat profil tutor...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
          <span className="text-xl">!</span>
        </div>

        <h2 className="mt-4 font-bold text-[#35485E]">
          Profil Tidak Dapat Dimuat
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          {error || "Data profil tutor tidak ditemukan."}
        </p>

        <button
          type="button"
          onClick={loadProfile}
          className="mt-5 rounded-xl bg-[#529F93] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#438B80]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const status = statusConfig[profile.employmentStatus] || {
    label: profile.employmentStatus || "Tidak diketahui",
    className: "bg-gray-100 text-gray-600",
  };

  const branches = Array.isArray(profile.branchAssignments)
    ? profile.branchAssignments
    : [];

  const activeBranches = branches.filter((branch) => !branch.assignedUntil);

  const expertise = Array.isArray(profile.expertise) ? profile.expertise : [];

  const initials = (profile.fullName || "T").trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <div>
        <p className="text-sm font-medium text-[#70AFA4]">Area Tutor</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#35485E]">
          Profil Saya
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Informasi akun dan data profesional Anda sebagai tutor Ilyon Academy.
        </p>
      </div>

      {/* Profile Summary */}
      <section className="overflow-hidden rounded-2xl border border-[#EAECE8] bg-white shadow-sm">
        <div className="h-28 bg-gradient-to-r from-[#DCEFEA] via-[#EAF4EF] to-[#F8F2DF]" />

        <div className="px-5 pb-6 sm:px-7">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-[#70B8AE] text-3xl font-extrabold text-white shadow-sm">
                {initials}
              </div>

              <div className="min-w-0 pb-1">
                <h2 className="break-words text-xl font-bold text-[#35485E]">
                  {profile.fullName || "Nama Tutor"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {profile.tutorCode || "Kode tutor belum tersedia"}
                </p>
              </div>
            </div>

            <span
              className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${status.className}`}
            >
              {status.label}
            </span>
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem label="Email" value={profile.email} />
            <InfoItem label="Nomor Telepon" value={profile.phone} />
            <InfoItem
              label="Tanggal Bergabung"
              value={formatDate(profile.joinDate)}
            />
          </div>
        </div>
      </section>

      {/* Personal Information */}
      <SectionCard
        title="Informasi Pribadi"
        description="Informasi dasar yang terhubung dengan akun Anda."
      >
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <InfoItem label="Nama Lengkap" value={profile.fullName} />
          <InfoItem label="Email" value={profile.email} />
          <InfoItem label="Nomor Telepon" value={profile.phone} />
          <InfoItem label="Alamat" value={profile.address} />
        </div>
      </SectionCard>

      {/* Professional Information */}
      <SectionCard
        title="Informasi Profesional"
        description="Riwayat pendidikan dan keahlian Anda sebagai tutor."
      >
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Jenjang Pendidikan" value={profile.educationLevel} />
          <InfoItem label="Jurusan" value={profile.educationMajor} />
          <InfoItem
            label="Pengalaman Mengajar"
            value={formatExperience(profile.experienceYears)}
          />
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="text-xs font-medium text-slate-400">Bidang Keahlian</p>

          {expertise.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {expertise.map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="rounded-full bg-[#EAF5F1] px-3 py-2 text-xs font-semibold text-[#438B80]"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Belum ada bidang keahlian yang ditambahkan.
            </p>
          )}
        </div>
      </SectionCard>

      {/* Branch Information */}
      <SectionCard
        title="Penugasan Cabang"
        description="Daftar cabang tempat Anda mendapatkan penugasan."
      >
        {branches.length > 0 ? (
          <div className="space-y-3">
            {branches.map((branch, index) => {
              const isActive = !branch.assignedUntil;

              return (
                <div
                  key={branch.id || `${branch.branchId}-${index}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-[#35485E]">
                      {branch.branchName || branch.name || "Cabang"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Mulai: {formatDate(branch.assignedFrom)}
                    </p>
                    {branch.assignedUntil && (
                      <p className="mt-1 text-xs text-slate-400">
                        Berakhir: {formatDate(branch.assignedUntil)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {branch.isPrimary && (
                      <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                        Cabang Utama
                      </span>
                    )}
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isActive ? "Penugasan Aktif" : "Riwayat"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Belum ada data penugasan cabang.
          </p>
        )}

        <p className="mt-4 text-xs text-slate-400">
          {activeBranches.length} penugasan yang belum memiliki tanggal akhir.
        </p>
      </SectionCard>

      {/* Emergency Contact */}
      <SectionCard
        title="Kontak Darurat"
        description="Kontak yang dapat dihubungi dalam keadaan darurat."
      >
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <InfoItem label="Nama Kontak" value={profile.emergencyContactName} />
          <InfoItem
            label="Nomor Telepon"
            value={profile.emergencyContactPhone}
          />
        </div>
      </SectionCard>

      <div className="rounded-xl border border-[#E5EEE9] bg-[#F5FAF7] p-4">
        <p className="text-sm leading-relaxed text-[#52766D]">
          <strong>Informasi:</strong> Data pekerjaan dan penugasan cabang
          dikelola oleh administrator Ilyon Academy. Hubungi admin apabila
          terdapat informasi yang perlu diperbarui.
        </p>
      </div>
    </div>
  );
}

export default TutorProfile;
