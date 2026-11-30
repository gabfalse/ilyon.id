import { z } from "zod";

// ==========================================
// PARAMETER UUID
// ==========================================

export const uuidParamSchema = z.object({
  id: z.uuid(),
});

export const sopVersionParamsSchema = z.object({
  id: z.uuid(),
  versionId: z.uuid(),
});

// ==========================================
// KATEGORI SOP
// ==========================================

export const createSopCategorySchema = z.object({
  categoryCode: z
    .string()
    .trim()
    .min(1, "Kode kategori wajib diisi.")
    .max(30, "Kode kategori maksimal 30 karakter."),

  categoryName: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(150, "Nama kategori maksimal 150 karakter."),

  description: z.string().trim().max(2000).nullable().optional(),

  sortOrder: z.number().int().min(0).optional(),
});

export const updateSopCategorySchema = createSopCategorySchema
  .extend({
    isActive: z.boolean().optional(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data kategori harus diubah.",
  });

// ==========================================
// DOKUMEN SOP
// ==========================================

export const createSopSchema = z.object({
  categoryId: z.uuid(),

  sopCode: z
    .string()
    .trim()
    .min(1, "Kode dokumen wajib diisi.")
    .max(50, "Kode dokumen maksimal 50 karakter."),

  sopName: z
    .string()
    .trim()
    .min(1, "Nama dokumen wajib diisi.")
    .max(200, "Nama dokumen maksimal 200 karakter."),

  documentType: z.enum(["sop", "form", "template", "reference", "policy"]),

  description: z.string().trim().max(5000).nullable().optional(),
});

export const updateSopSchema = z
  .object({
    categoryId: z.uuid().optional(),

    sopCode: z.string().trim().min(1).max(50).optional(),

    sopName: z.string().trim().min(1).max(200).optional(),

    documentType: z
      .enum(["sop", "form", "template", "reference", "policy"])
      .optional(),

    description: z.string().trim().max(5000).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data dokumen harus diubah.",
  });

// ==========================================
// BAGIAN / SECTION SOP
// ==========================================

export const sopSectionSchema = z.object({
  sectionTitle: z.string().trim().min(1, "Judul bagian wajib diisi.").max(200),

  sectionContent: z.string().default(""),

  contentFormat: z.enum(["html", "markdown", "plain_text"]).default("html"),

  sortOrder: z.number().int().min(0),
});

// ==========================================
// VALIDASI KUMPULAN SECTION
// ==========================================

export const sopSectionsSchema = z.object({
  sections: z
    .array(sopSectionSchema)
    .min(1, "Dokumen harus memiliki minimal satu bagian.")
    .max(100, "Maksimal 100 bagian dalam satu dokumen.")
    .refine(
      (sections) => {
        const orders = sections.map((item) => item.sortOrder);
        return new Set(orders).size === orders.length;
      },
      {
        message: "Urutan bagian tidak boleh duplikat.",
      },
    ),
});

// ==========================================
// MEMBUAT REVISI BARU
// ==========================================

export const createSopVersionSchema = z.object({
  revisionNotes: z.string().trim().max(5000).nullable().optional(),

  sections: sopSectionsSchema.shape.sections,
});

// ==========================================
// MEMPERBARUI DRAFT REVISI
// ==========================================

export const updateSopVersionSchema = z
  .object({
    revisionNotes: z.string().trim().max(5000).nullable().optional(),

    sections: sopSectionsSchema.shape.sections.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu data revisi harus diubah.",
  });

// ==========================================
// TANGGAL BERLAKU PUBLIKASI
// ==========================================

export const publishSopSchema = z.object({
  effectiveDate: z.iso.date().nullable().optional(),
});

// ==========================================
// ROLE PEMBACA SOP
// ==========================================

export const updateSopAudienceSchema = z.object({
  roleIds: z
    .array(z.uuid())
    .max(20, "Maksimal 20 role pembaca.")
    .refine((roleIds) => new Set(roleIds).size === roleIds.length, {
      message: "Role pembaca tidak boleh duplikat.",
    }),
});
// ==========================================
// FILTER DAFTAR SOP
// ==========================================

export const listSopQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),

  categoryId: z.uuid().optional(),

  documentType: z
    .enum(["sop", "form", "template", "reference", "policy"])
    .optional(),

  status: z.enum(["draft", "published", "archived"]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});
