import { z } from "zod";

// ==========================================
// ENUM / PILIHAN NILAI
// ==========================================

const deliveryType = z.enum(["online", "onsite", "visit"]);

const learningMethod = z.enum(["regular", "private", "small_group", "clinic"]);

const billingPeriod = z.enum([
  "per_session",
  "weekly",
  "monthly",
  "package",
  "custom",
]);

const pricingUnit = z.enum(["per_student", "per_group"]);

// ==========================================
// VALIDASI DASAR PROGRAM
// ==========================================

const programBaseSchema = z.object({
  programCode: z
    .string()
    .trim()
    .min(2, "Kode program minimal 2 karakter.")
    .max(50, "Kode program maksimal 50 karakter.")
    .regex(
      /^[A-Z0-9_]+$/,
      "Kode program hanya boleh menggunakan huruf kapital, angka, dan underscore.",
    ),

  programName: z
    .string()
    .trim()
    .min(2, "Nama program minimal 2 karakter.")
    .max(150, "Nama program maksimal 150 karakter."),

  description: z.string().trim().nullable().optional(),

  defaultDurationMinutes: z.number().int().positive().nullable().optional(),

  defaultPrice: z
    .number()
    .min(0, "Harga default tidak boleh negatif.")
    .default(0),

  minStudents: z.number().int().positive().nullable().optional(),

  maxStudents: z.number().int().positive().nullable().optional(),

  isActive: z.boolean().default(true),
});

// ==========================================
// VALIDASI JUMLAH SISWA
// ==========================================

function validateStudentRange(data) {
  return (
    data.minStudents == null ||
    data.maxStudents == null ||
    data.maxStudents >= data.minStudents
  );
}

const studentRangeError = {
  message: "Maksimal siswa tidak boleh lebih kecil dari minimal siswa.",
  path: ["maxStudents"],
};

// ==========================================
// CREATE PROGRAM
// ==========================================

export const createProgramSchema = programBaseSchema.refine(
  validateStudentRange,
  studentRangeError,
);

// ==========================================
// UPDATE PROGRAM
// ==========================================

export const updateProgramSchema = programBaseSchema
  .partial()
  .refine(validateStudentRange, studentRangeError)
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data program harus diisi.",
  });

// ==========================================
// UPDATE STATUS PROGRAM
// ==========================================

export const updateProgramStatusSchema = z.object({
  isActive: z.boolean({
    required_error: "Status program wajib diisi.",
    invalid_type_error: "Status program harus berupa boolean.",
  }),
});

// ==========================================
// VALIDASI DASAR PROGRAM OFFERING
// ==========================================

const offeringBaseSchema = z.object({
  offeringCode: z
    .string()
    .trim()
    .min(2, "Kode offering minimal 2 karakter.")
    .max(50, "Kode offering maksimal 50 karakter.")
    .regex(
      /^[A-Z0-9_]+$/,
      "Kode offering hanya boleh menggunakan huruf kapital, angka, dan underscore.",
    ),

  offeringName: z
    .string()
    .trim()
    .min(2, "Nama offering minimal 2 karakter.")
    .max(150, "Nama offering maksimal 150 karakter."),

  deliveryType,

  learningMethod,

  billingPeriod,

  price: z.number().min(0, "Harga tidak boleh negatif.").default(0),

  pricingUnit: pricingUnit.default("per_student"),

  // Semua Offering wajib memiliki kuota pertemuan tetap.
  meetingQuota: z
    .number({
      required_error: "Kuota pertemuan wajib diisi.",
      invalid_type_error: "Kuota pertemuan harus berupa angka.",
    })
    .int("Kuota pertemuan harus berupa bilangan bulat.")
    .positive("Kuota pertemuan minimal 1."),

  minStudents: z.number().int().positive().nullable().optional(),

  maxStudents: z.number().int().positive().nullable().optional(),

  sessionDurationMinutes: z.number().int().positive().nullable().optional(),

  isFlexibleDuration: z.boolean().default(false),

  description: z.string().trim().nullable().optional(),

  isActive: z.boolean().default(true),
});

// ==========================================
// CREATE OFFERING
// ==========================================

export const createOfferingSchema = offeringBaseSchema.refine(
  validateStudentRange,
  studentRangeError,
);

// ==========================================
// UPDATE OFFERING
// ==========================================

export const updateOfferingSchema = offeringBaseSchema
  .partial()
  .refine(validateStudentRange, studentRangeError)
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data offering harus diisi.",
  });

// ==========================================
// UPDATE STATUS OFFERING
// ==========================================

export const updateOfferingStatusSchema = z.object({
  isActive: z.boolean({
    required_error: "Status offering wajib diisi.",
    invalid_type_error: "Status offering harus berupa boolean.",
  }),
});

// ==========================================
// CREATE PROGRAM SUBJECT
// ==========================================

export const createProgramSubjectSchema = z.object({
  subjectId: z.string().uuid("ID Subject tidak valid."),

  isRequired: z.boolean().default(false),
});

// ==========================================
// UPDATE PROGRAM SUBJECT
// ==========================================

export const updateProgramSubjectSchema = z.object({
  isRequired: z.boolean({
    required_error: "Status wajib/pilihan Subject harus diisi.",
    invalid_type_error: "Status wajib/pilihan Subject harus berupa boolean.",
  }),
});
