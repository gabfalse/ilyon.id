import { z } from "zod";

// ==========================================
// DATE VALIDATION
// ==========================================

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Tanggal tidak valid.");

const uuidSchema = z.string().uuid("ID tidak valid.");

const optionalTextSchema = z
  .string()
  .trim()
  .max(1000, "Maksimal 1000 karakter.")
  .nullable()
  .optional()
  .transform((value) => value || null);

// ==========================================
// FINANCE DASHBOARD QUERY
// ==========================================

export const financeDashboardQuerySchema = z
  .object({
    period: z
      .enum([
        "today",
        "this_week",
        "this_month",
        "last_month",
        "this_year",
        "custom",
        "all_time",
      ])
      .default("this_month"),

    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.period === "custom") {
      if (!data.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["startDate"],
          message: "Tanggal awal wajib diisi.",
        });
      }

      if (!data.endDate) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Tanggal akhir wajib diisi.",
        });
      }

      if (data.startDate && data.endDate && data.startDate > data.endDate) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Tanggal akhir tidak boleh sebelum tanggal awal.",
        });
      }
    }
  });

// ==========================================
// INCOME LIST QUERY
// ==========================================

export const incomeListQuerySchema = z
  .object({
    categoryId: uuidSchema.optional(),

    status: z.enum(["draft", "pending", "approved", "rejected"]).optional(),

    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.startDate > data.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Tanggal akhir tidak boleh sebelum tanggal awal.",
      });
    }
  });

// ==========================================
// INCOME CREATE
// ==========================================

export const createIncomeSchema = z.object({
  branchId: uuidSchema.optional(),

  categoryId: uuidSchema.nullable().optional(),

  incomeDate: dateSchema,

  description: z
    .string()
    .trim()
    .min(3, "Deskripsi minimal 3 karakter.")
    .max(1000, "Deskripsi maksimal 1000 karakter."),

  amount: z.coerce
    .number()
    .positive("Nominal pemasukan harus lebih dari 0.")
    .max(9999999999999.99, "Nominal pemasukan terlalu besar."),

  paymentMethod: z.enum(["cash", "qris"], {
    message: "Metode pembayaran harus tunai atau QRIS.",
  }),

  referenceNumber: z
    .string()
    .trim()
    .max(100, "Nomor referensi maksimal 100 karakter.")
    .nullable()
    .optional()
    .transform((value) => value || null),

  notes: optionalTextSchema,
});

// ==========================================
// INCOME UPDATE
// ==========================================

const patchOptionalTextSchema = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().trim().max(1000, "Maksimal 1000 karakter.").nullable().optional(),
);

export const updateIncomeSchema = z
  .object({
    categoryId: uuidSchema.nullable().optional(),

    incomeDate: dateSchema.optional(),

    description: z
      .string()
      .trim()
      .min(3, "Deskripsi minimal 3 karakter.")
      .max(1000, "Deskripsi maksimal 1000 karakter.")
      .optional(),

    amount: z.coerce
      .number()
      .positive("Nominal pemasukan harus lebih dari 0.")
      .max(9999999999999.99, "Nominal pemasukan terlalu besar.")
      .optional(),

    paymentMethod: z
      .enum(["cash", "qris"], {
        message: "Metode pembayaran harus tunai atau QRIS.",
      })
      .optional(),

    referenceNumber: patchOptionalTextSchema,

    notes: patchOptionalTextSchema,
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Minimal satu data harus diubah.",
  });

// ==========================================
// INCOME DETAIL PARAMS
// ==========================================

export const incomeIdParamSchema = z.object({
  id: uuidSchema,
});
