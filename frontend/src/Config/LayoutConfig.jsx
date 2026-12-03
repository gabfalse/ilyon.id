export const ROLE_CONFIG = {
  super_admin: {
    label: "Admin Pusat",
    initial: "AP",
    menuTitle: "Menu Utama",
  },

  branch_admin: {
    label: "Admin Cabang",
    initial: "AC",
    menuTitle: "Menu Utama",
  },

  tutor: {
    label: "Tutor",
    initial: "T",
    menuTitle: "Menu Utama",
  },

  user: {
    label: "Pengguna",
    initial: "U",
    menuTitle: "Menu Portal",
  },
};

const ADMIN_MENU = [
  { label: "Dashboard", path: "/admin/dashboard", icon: "⌂" },
  { label: "Manajemen Cabang", path: "/admin/branches", icon: "▦" },
  { label: "Data Siswa", path: "/admin/students", icon: "♙" },
  { label: "Manajemen Enrollment", path: "/admin/enrollments", icon: "▤" },
  {
    label: "Manajemen Kontrak",
    path: "/admin/enrollment-contracts",
    icon: "▤",
  },
  {
    label: "Konfirmasi Pengajuan Anak",
    path: "/admin/parent-student-claims",
    icon: "✓",
  },
  {
    label: "Permintaan Perubahan Data Anak",
    path: "/admin/student-profile-change-requests",
    icon: "✎",
  },
  { label: "Data Tutor", path: "/admin/tutors", icon: "♧" },
  { label: "Manajemen Staff", path: "/admin/staff", icon: "♙" },
  { label: "Rekrutmen", path: "/admin/recruitment", icon: "♧" },
  { label: "Manajemen Pengguna", path: "/admin/users", icon: "♙" },
  { label: "Program Belajar", path: "/admin/programs", icon: "▤" },
  { label: "Mata Pelajaran", path: "/admin/subjects", icon: "▦" },
  { label: "Keuangan", path: "/admin/finance", icon: "◎" },
  { label: "Laporan", path: "/admin/reports/academic", icon: "▥" },
  { label: "SOP Management", path: "/admin/sop-management", icon: "▤" },
  { label: "Kategori SOP", path: "/admin/sop-categories", icon: "▦" },
  {
    label: "Pengaturan Organisasi",
    path: "/admin/organization-settings",
    icon: "⚙",
  },
];

const BRANCH_ADMIN_MENU = [
  { label: "Dashboard", path: "/branch/dashboard", icon: "⌂" },
  {
    label: "Konfirmasi Pengajuan Anak",
    path: "/branch/parent-student-claims",
    icon: "✓",
  },
  {
    label: "Permintaan Perubahan Data Anak",
    path: "/branch/student-profile-change-requests",
    icon: "✎",
  },
  { label: "Data Siswa", icon: "♙", disabled: true },
  { label: "Data Tutor", icon: "♧", disabled: true },
  { label: "Program Belajar", path: "/branch/programs", icon: "▤" },
  { label: "Mata Pelajaran", path: "/branch/subjects", icon: "▦" },
  { label: "Kelas & Jadwal", icon: "▦", disabled: true },
  { label: "Absensi", icon: "✓", disabled: true },
  { label: "Keuangan", path: "/branch/finance", icon: "◎" },
  { label: "Laporan Akademik", path: "/admin/reports/academic", icon: "▥" },
  { label: "Dokumen SOP", path: "/branch/sop", icon: "▤" },
];

const TUTOR_MENU = [
  { label: "Dashboard", path: "/tutor/dashboard", icon: "⌂" },
  { label: "Siswa Saya", path: "/tutor/siswa", icon: "♙" },
  {
    label: "Kehadiran & Laporan Belajar",
    path: "/tutor/laporan-belajar",
    icon: "▤",
  },
  { label: "Kehadiran Harian", path: "/tutor/kehadiran-harian", icon: "▦" },
  { label: "Profil Saya", path: "/tutor/profil", icon: "⚙" },
];

const USER_NORMAL_MENU = [
  { label: "Dashboard", path: "/user/dashboard", icon: "⌂" },
  { label: "Program Belajar", path: "/programs", icon: "▤" },
  { label: "Rekrutmen", path: "/recruitment", icon: "♧" },
  { label: "Status Pengajuan", path: "/recruitment/tracking", icon: "▥" },
  { label: "Pengaturan Akun", path: "/user/pengaturan-akun", icon: "⚙" },
];

const USER_PARENT_MENU = [
  { label: "Dashboard", path: "/user/dashboard", icon: "⌂" },
  { label: "Program Belajar", path: "/programs", icon: "▤" },
  { label: "Data Anak", path: "/user/data-anak", icon: "♙" },
  { label: "Pendaftaran Anak", path: "/user/pendaftaran-anak", icon: "＋" },
  { label: "Riwayat Kehadiran", path: "/user/kehadiran", icon: "✓" },
  { label: "Pengaturan Akun", path: "/user/pengaturan-akun", icon: "⚙" },
];

export const MENU_CONFIG = {
  super_admin: ADMIN_MENU,
  branch_admin: BRANCH_ADMIN_MENU,
  tutor: TUTOR_MENU,
};

export function getLayoutMenu(roleCode, activeMode = "normal") {
  if (roleCode === "user") {
    return activeMode === "parent" ? USER_PARENT_MENU : USER_NORMAL_MENU;
  }

  return MENU_CONFIG[roleCode] || [];
}

export function getLayoutRole(user) {
  const roles = Array.isArray(user?.roles) ? user.roles : [];

  const hasRole = (role) =>
    roles.some((item) =>
      typeof item === "string" ? item === role : item?.roleCode === role,
    );

  return (
    ["super_admin", "branch_admin", "tutor"].find(hasRole) ||
    (hasRole("user") ? "user" : null)
  );
}
