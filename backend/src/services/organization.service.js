import { pool } from "../config/database.js";
import { getOrganizationBrandingUrl } from "./organizationBranding.service.js";
// ==========================================
// GET ORGANIZATION PROFILE
// ==========================================

export async function getOrganizationProfile(organizationId) {
  const query = `
    SELECT
      o.id AS organization_id,
      o.name AS organization_name,
      o.slug AS organization_slug,
      o.is_active AS organization_is_active,

      os.id AS settings_id,
      os.legal_name,
      os.founded_year,
      os.logo_file_id,
      os.email,
      os.phone,
      os.whatsapp,
      os.website_url,
      os.address,
      os.city,
      os.province,
      os.postal_code,
      os.social_links,
      os.timezone,
      os.currency,
      os.settings,

      logo.file_url AS logo_url,
logo.storage_key AS logo_storage_key,

      ob.id AS branding_id,
      ob.short_name,
      ob.tagline,
      ob.description,
      ob.favicon_file_id,
      favicon.file_url AS favicon_url,
favicon.storage_key AS favicon_storage_key,
      ob.primary_color,
      ob.secondary_color,
      ob.accent_color,
      ob.background_color,
      ob.surface_color,
      ob.text_color,
      ob.font_family,
      ob.theme,

      os.created_at,
      os.updated_at

    FROM organizations o

    INNER JOIN organization_settings os
      ON os.organization_id = o.id

    LEFT JOIN organization_branding ob
      ON ob.organization_id = o.id

    LEFT JOIN files logo
      ON logo.id = os.logo_file_id

    LEFT JOIN files favicon
      ON favicon.id = ob.favicon_file_id

    WHERE o.id = $1
    LIMIT 1
  `;

  const result = await pool.query(query, [organizationId]);

  if (!result.rows.length) {
    return null;
  }

  const row = result.rows[0];
  const [logoSignedUrl, faviconSignedUrl] = await Promise.all([
    row.logo_storage_key
      ? getOrganizationBrandingUrl(row.logo_storage_key)
      : null,

    row.favicon_storage_key
      ? getOrganizationBrandingUrl(row.favicon_storage_key)
      : null,
  ]);

  return {
    organization: {
      id: row.organization_id,
      name: row.organization_name,
      slug: row.organization_slug,
      isActive: row.organization_is_active,
    },

    profile: {
      legalName: row.legal_name,
      foundedYear: row.founded_year,
      logoFileId: row.logo_file_id,
      logoUrl: logoSignedUrl || row.logo_url,
      email: row.email,
      phone: row.phone,
      whatsapp: row.whatsapp,
      websiteUrl: row.website_url,
      address: row.address,
      city: row.city,
      province: row.province,
      postalCode: row.postal_code,
      socialLinks: row.social_links || {},
      timezone: row.timezone,
      currency: row.currency,
      settings: row.settings || {},
    },

    branding: {
      shortName: row.short_name,
      tagline: row.tagline,
      description: row.description,
      faviconFileId: row.favicon_file_id,
      faviconUrl: faviconSignedUrl || row.favicon_url,
      primaryColor: row.primary_color,
      secondaryColor: row.secondary_color,
      accentColor: row.accent_color,
      backgroundColor: row.background_color,
      surfaceColor: row.surface_color,
      textColor: row.text_color,
      fontFamily: row.font_family,
      theme: row.theme,
    },

    timestamps: {
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
  };
}

// ==========================================
// UPDATE ORGANIZATION
// ==========================================

export async function updateOrganization(organizationId, payload) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { organization = {}, profile = {}, branding = {} } = payload;

    // Pastikan organisasi tersedia
    const organizationResult = await client.query(
      `SELECT id FROM organizations WHERE id = $1 FOR UPDATE`,
      [organizationId],
    );

    if (!organizationResult.rows.length) {
      const error = new Error("Organisasi tidak ditemukan.");
      error.statusCode = 404;
      throw error;
    }

    // ======================================
    // UPDATE NAMA ORGANISASI
    // ======================================

    if (organization.name !== undefined) {
      const organizationName = organization.name.trim();

      if (organizationName.length < 3) {
        const error = new Error("Nama organisasi minimal 3 karakter.");
        error.statusCode = 400;
        throw error;
      }

      await client.query(
        `UPDATE organizations
     SET name = $1, updated_at = NOW()
     WHERE id = $2`,
        [organizationName, organizationId],
      );

      await client.query(
        `UPDATE organization_settings
     SET organization_name = $1, updated_at = NOW()
     WHERE organization_id = $2`,
        [organizationName, organizationId],
      );
    }

    // ======================================
    // UPDATE PROFILE
    // ======================================

    const profileColumns = {
      legalName: "legal_name",
      foundedYear: "founded_year",
      email: "email",
      phone: "phone",
      whatsapp: "whatsapp",
      websiteUrl: "website_url",
      address: "address",
      city: "city",
      province: "province",
      postalCode: "postal_code",
      socialLinks: "social_links",
      timezone: "timezone",
      currency: "currency",
    };

    if (profile) {
      const values = [];
      const updates = [];

      for (const [key, column] of Object.entries(profileColumns)) {
        if (profile[key] !== undefined) {
          values.push(
            key === "socialLinks" ? JSON.stringify(profile[key]) : profile[key],
          );

          updates.push(
            `${column} = $${values.length}${
              key === "socialLinks" ? "::jsonb" : ""
            }`,
          );
        }
      }

      if (updates.length > 0) {
        values.push(organizationId);

        await client.query(
          `UPDATE organization_settings
           SET ${updates.join(", ")}, updated_at = NOW()
           WHERE organization_id = $${values.length}`,
          values,
        );
      }
    }

    // ======================================
    // UPDATE BRANDING
    // ======================================

    const brandingColumns = {
      shortName: "short_name",
      tagline: "tagline",
      description: "description",
      primaryColor: "primary_color",
      secondaryColor: "secondary_color",
      accentColor: "accent_color",
      backgroundColor: "background_color",
      surfaceColor: "surface_color",
      textColor: "text_color",
      fontFamily: "font_family",
      theme: "theme",
    };

    if (branding) {
      const entries = Object.entries(brandingColumns).filter(
        ([key]) => branding[key] !== undefined,
      );

      if (entries.length > 0) {
        const existing = await client.query(
          `SELECT id
           FROM organization_branding
           WHERE organization_id = $1`,
          [organizationId],
        );

        if (existing.rows.length) {
          const values = [];
          const updates = [];

          for (const [key, column] of entries) {
            values.push(branding[key]);
            updates.push(`${column} = $${values.length}`);
          }

          values.push(organizationId);

          await client.query(
            `UPDATE organization_branding
             SET ${updates.join(", ")}, updated_at = NOW()
             WHERE organization_id = $${values.length}`,
            values,
          );
        } else {
          const columns = entries.map(([, column]) => column);
          const values = entries.map(([key]) => branding[key]);

          await client.query(
            `INSERT INTO organization_branding (
              organization_id,
              ${columns.join(", ")}
            )
            VALUES (
              $1,
              ${values.map((_, index) => `$${index + 2}`).join(", ")}
            )`,
            [organizationId, ...values],
          );
        }
      }
    }

    await client.query("COMMIT");

    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
