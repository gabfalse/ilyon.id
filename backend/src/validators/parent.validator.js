import { z } from "zod";

// ==========================================
// PARENT PROFILE FIELDS
// ==========================================

const parentProfileFields = {
  fullName: z
    .string()
    .trim()
    .min(2, "Nama orang tua minimal 2 karakter")
    .max(180, "Nama orang tua maksimal 180 karakter"),

  relationshipLabel: z
    .string()
    .trim()
    .max(80, "Hubungan maksimal 80 karakter")
    .nullish()
    .transform((value) => value || null),

  phone: z
    .string()
    .trim()
    .max(40, "Nomor telepon maksimal 40 karakter")
    .nullish()
    .transform((value) => value || null),

  whatsapp: z
    .string()
    .trim()
    .max(40, "Nomor WhatsApp maksimal 40 karakter")
    .nullish()
    .transform((value) => value || null),

  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(180, "Email maksimal 180 karakter")
    .or(z.literal(""))
    .nullish()
    .transform((value) => value || null),

  address: z
    .string()
    .trim()
    .max(5000, "Alamat maksimal 5000 karakter")
    .nullish()
    .transform((value) => value || null),

  notes: z
    .string()
    .trim()
    .max(5000, "Catatan maksimal 5000 karakter")
    .nullish()
    .transform((value) => value || null),
};

// ==========================================
// CREATE PARENT VALIDATOR
// ==========================================

export const createParentSchema = z.object({
  userId: z.uuid("Akun pengguna tidak valid"),
  ...parentProfileFields,
});

// ==========================================
// UPDATE PARENT VALIDATOR
// ==========================================

export const updateParentSchema = z
  .object(parentProfileFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data harus diubah",
  });

// ==========================================
// LINK PARENT WITH STUDENT VALIDATOR
// ==========================================

export const linkParentStudentSchema = z.object({
  studentId: z.uuid("ID siswa tidak valid"),

  relationshipLabel: z
    .string()
    .trim()
    .max(80, "Hubungan maksimal 80 karakter")
    .nullish()
    .transform((value) => value || null),

  isPrimaryContact: z.boolean().default(false),

  canViewProgress: z.boolean().default(false),

  canReceiveNotifications: z.boolean().default(false),
});

// ==========================================
// PARENT STUDENT CLAIM VALIDATOR
// ==========================================

export const createParentStudentClaimSchema = z
  .object({
    branchId: z.uuid("Unit tidak valid"),

    // Pilihan 1: siswa yang sudah terdaftar.
    requestedStudentId: z.uuid("ID siswa tidak valid").optional(),

    // Pilihan 2: siswa baru.
    studentName: z
      .string()
      .trim()
      .min(2, "Nama siswa minimal 2 karakter")
      .max(180, "Nama siswa maksimal 180 karakter")
      .optional(),

    birthDate: z.iso.date("Tanggal lahir tidak valid").optional(),

    whatsappNumber: z
      .string()
      .trim()
      .min(8, "Nomor WhatsApp minimal 8 karakter")
      .max(30, "Nomor WhatsApp maksimal 30 karakter"),

    relationshipLabel: z
      .string()
      .trim()
      .max(80, "Hubungan maksimal 80 karakter")
      .nullish()
      .transform((value) => value || null),
  })
  .refine(
    (data) =>
      (Boolean(data.requestedStudentId) &&
        !data.studentName &&
        !data.birthDate) ||
      (!data.requestedStudentId &&
        Boolean(data.studentName) &&
        Boolean(data.birthDate)),
    {
      message:
        "Pilih siswa terdaftar atau isi nama dan tanggal lahir siswa baru.",
      path: ["requestedStudentId"],
    },
  );

// ==========================================
// REJECT PARENT STUDENT CLAIM VALIDATOR
// ==========================================

export const rejectParentStudentClaimSchema = z.object({
  reviewNotes: z
    .string()
    .trim()
    .max(1000, "Catatan penolakan maksimal 1000 karakter")
    .nullish()
    .transform((value) => value || null),
});

// ==========================================
// STUDENT PROFILE CHANGE REQUEST VALIDATOR
// ==========================================

const studentProfileChangeFields = {
  fullName: z
    .string()
    .trim()
    .min(2, "Nama siswa minimal 2 karakter.")
    .max(180, "Nama siswa maksimal 180 karakter.")
    .optional(),

  nickname: z
    .string()
    .trim()
    .max(100, "Nama panggilan maksimal 100 karakter.")
    .nullable()
    .optional(),

  gender: z
    .enum(["male", "female", "other", "unspecified"], {
      error: "Jenis kelamin tidak valid.",
    })
    .nullable()
    .optional(),

  birthDate: z.iso.date("Tanggal lahir tidak valid.").nullable().optional(),

  schoolName: z
    .string()
    .trim()
    .max(180, "Nama sekolah maksimal 180 karakter.")
    .nullable()
    .optional(),

  schoolGrade: z
    .string()
    .trim()
    .max(80, "Kelas sekolah maksimal 80 karakter.")
    .nullable()
    .optional(),

  schoolDismissalTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
      "Format jam pulang sekolah tidak valid.",
    )
    .nullable()
    .optional(),

  address: z
    .string()
    .trim()
    .max(2000, "Alamat maksimal 2000 karakter.")
    .nullable()
    .optional(),

  city: z
    .string()
    .trim()
    .max(100, "Kota maksimal 100 karakter.")
    .nullable()
    .optional(),

  province: z
    .string()
    .trim()
    .max(100, "Provinsi maksimal 100 karakter.")
    .nullable()
    .optional(),

  studentPhone: z
    .string()
    .trim()
    .max(40, "Nomor telepon siswa maksimal 40 karakter.")
    .nullable()
    .optional(),

  parentPhone: z
    .string()
    .trim()
    .max(40, "Nomor telepon orang tua maksimal 40 karakter.")
    .nullable()
    .optional(),
};

// ==========================================
// FRONTEND FIELD TO DATABASE FIELD MAPPING
// ==========================================

const studentProfileFieldMapping = {
  fullName: "full_name",
  nickname: "nickname",
  gender: "gender",
  birthDate: "birth_date",
  schoolName: "school_name",
  schoolGrade: "school_grade",
  schoolDismissalTime: "school_dismissal_time",
  address: "address",
  city: "city",
  province: "province",
  studentPhone: "student_phone",
  parentPhone: "parent_phone",
};

// ==========================================
// CREATE STUDENT PROFILE CHANGE REQUEST
// ==========================================

export const createStudentProfileChangeRequestSchema = z
  .object(studentProfileChangeFields)
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Minimal satu data siswa harus diajukan untuk perubahan.",
  })
  .transform((data) => {
    const requestedData = {};

    for (const [frontendField, databaseField] of Object.entries(
      studentProfileFieldMapping,
    )) {
      if (data[frontendField] !== undefined) {
        requestedData[databaseField] = data[frontendField];
      }
    }

    return requestedData;
  });

// ==========================================
// REJECT STUDENT PROFILE CHANGE REQUEST
// ==========================================

export const rejectStudentProfileChangeRequestSchema = z.object({
  reviewNotes: z
    .string()
    .trim()
    .min(1, "Alasan penolakan wajib diisi.")
    .max(1000, "Catatan penolakan maksimal 1000 karakter."),
});
