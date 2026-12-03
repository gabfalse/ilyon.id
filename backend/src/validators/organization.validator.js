import { z } from "zod";

// ==========================================
// HELPER
// ==========================================

const nullableString = (max, message) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => value || null);

const optionalEmail = z
  .string()
  .trim()
  .max(180, "Email maksimal 180 karakter")
  .transform((value) => value || null)
  .pipe(z.string().email("Format email tidak valid").nullable())
  .nullish();

const optionalUrl = z
  .string()
  .trim()
  .max(500, "Website maksimal 500 karakter")
  .transform((value) => value || null)
  .pipe(z.string().url("Format URL website tidak valid").nullable())
  .nullish();

// ==========================================
// UPDATE ORGANIZATION
// ==========================================

export const updateOrganizationNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama organisasi minimal 3 karakter")
    .max(150, "Nama organisasi maksimal 150 karakter")
    .optional(),
});

// ==========================================
// UPDATE ORGANIZATION PROFILE
// ==========================================

export const updateOrganizationProfileSchema = z.object({
  legalName: nullableString(200, "Nama legal maksimal 200 karakter"),

  foundedYear: z
    .number()
    .int("Tahun berdiri harus berupa bilangan bulat")
    .min(1800, "Tahun berdiri tidak valid")
    .max(2200, "Tahun berdiri tidak valid")
    .nullable()
    .optional(),

  email: optionalEmail,
  phone: nullableString(40, "Nomor telepon maksimal 40 karakter"),
  whatsapp: nullableString(40, "Nomor WhatsApp maksimal 40 karakter"),
  websiteUrl: optionalUrl,

  address: nullableString(5000, "Alamat maksimal 5000 karakter"),
  city: nullableString(100, "Nama kota maksimal 100 karakter"),
  province: nullableString(100, "Nama provinsi maksimal 100 karakter"),
  postalCode: nullableString(20, "Kode pos maksimal 20 karakter"),

  socialLinks: z.record(z.string(), z.string().trim().max(500)).optional(),

  timezone: z.string().trim().min(1).max(100).optional(),
  currency: z.string().trim().length(3).optional(),
});

// ==========================================
// UPDATE ORGANIZATION BRANDING
// ==========================================

export const updateOrganizationBrandingSchema = z.object({
  shortName: nullableString(50, "Nama singkat maksimal 50 karakter"),
  tagline: nullableString(200, "Tagline maksimal 200 karakter"),
  description: nullableString(2000, "Deskripsi maksimal 2000 karakter"),

  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna utama tidak valid")
    .optional(),

  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna sekunder tidak valid")
    .optional(),

  accentColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna aksen tidak valid")
    .optional(),

  backgroundColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna background tidak valid")
    .optional(),

  surfaceColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna surface tidak valid")
    .optional(),

  textColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna teks tidak valid")
    .optional(),

  fontFamily: z.string().trim().min(1).max(100).optional(),

  theme: z.enum(["light", "dark", "system"]).optional(),
});

// ==========================================
// GENERIC UPDATE VALIDATOR
// ==========================================

export const updateOrganizationSchema = z
  .object({
    organization: updateOrganizationNameSchema.optional(),
    profile: updateOrganizationProfileSchema.optional(),
    branding: updateOrganizationBrandingSchema.optional(),
  })
  .refine(
    (data) =>
      (data.organization && Object.keys(data.organization).length > 0) ||
      (data.profile && Object.keys(data.profile).length > 0) ||
      (data.branding && Object.keys(data.branding).length > 0),
    {
      message: "Minimal satu data organisasi harus diubah",
    },
  );
