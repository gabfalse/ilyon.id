import { pool } from "../config/database.js";
import { createAuditLog } from "./auditLog.service.js";
import { AppError } from "../utils/appError.js";

// ==========================================
// HELPER
// ==========================================

function throwNotFound(message = "Data SOP tidak ditemukan.") {
  throw new AppError(message, 404, "NOT_FOUND");
}

function throwConflict(message) {
  throw new AppError(message, 409, "CONFLICT");
}

function throwBadRequest(message) {
  throw new AppError(message, 400, "BAD_REQUEST");
}

function getAuditMetadata(userId, metadata = {}) {
  return {
    userId,
    branchId: null,
    ipAddress: metadata.ipAddress || null,
    userAgent: metadata.userAgent || null,
  };
}

async function writeAudit(
  db,
  userId,
  action,
  entityTable,
  entityId,
  oldValues,
  newValues,
  metadata = {},
) {
  await createAuditLog(
    {
      ...getAuditMetadata(userId, metadata),
      action,
      entityTable,
      entityId,
      oldValues,
      newValues,
    },
    db,
  );
}

async function getSopVersion(sopId, versionId, db = pool) {
  const result = await db.query(
    `
      SELECT *
      FROM sop_versions
      WHERE id = $1 AND sop_id = $2
      LIMIT 1
    `,
    [versionId, sopId],
  );

  return result.rows[0] || null;
}

async function getSopSections(versionId, db = pool) {
  const result = await db.query(
    `
      SELECT
        id,
        section_title AS "sectionTitle",
        section_content AS "sectionContent",
        content_format AS "contentFormat",
        sort_order AS "sortOrder"
      FROM sop_sections
      WHERE sop_version_id = $1
      ORDER BY sort_order ASC
    `,
    [versionId],
  );

  return result.rows;
}

async function replaceSopSections(db, versionId, sections) {
  await db.query(`DELETE FROM sop_sections WHERE sop_version_id = $1`, [
    versionId,
  ]);

  for (const section of sections) {
    await db.query(
      `
        INSERT INTO sop_sections (
          sop_version_id,
          section_title,
          section_content,
          content_format,
          sort_order
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
      [
        versionId,
        section.sectionTitle,
        section.sectionContent,
        section.contentFormat,
        section.sortOrder,
      ],
    );
  }
}

async function getSopOrFail(sopId, db = pool) {
  const result = await db.query(`SELECT * FROM sops WHERE id = $1 LIMIT 1`, [
    sopId,
  ]);

  if (!result.rows[0]) {
    throwNotFound("Dokumen SOP tidak ditemukan.");
  }

  return result.rows[0];
}

async function getPublishedVersionForReader(sopId, roleCodes = [], db = pool) {
  const result = await db.query(
    `
      SELECT
        v.*,
        s.sop_code,
        s.sop_name,
        s.status AS sop_status
      FROM sops s
      INNER JOIN sop_versions v
        ON v.sop_id = s.id
        AND v.status = 'published'
      WHERE s.id = $1
        AND s.status = 'published'
        AND (
          EXISTS (
            SELECT 1
            FROM sop_audiences sa
            INNER JOIN roles r ON r.id = sa.role_id
            WHERE sa.sop_id = s.id
              AND r.role_code = ANY($2::varchar[])
          )
          OR 'super_admin' = ANY($2::varchar[])
        )
      LIMIT 1
    `,
    [sopId, roleCodes],
  );

  return result.rows[0] || null;
}

// ==========================================
// DAFTAR ROLE PEMBACA SOP
// ==========================================

export async function getSopAudienceRoles() {
  const result = await pool.query(
    `
      SELECT
        id,
        role_code AS "roleCode",
        role_name AS "roleName"
      FROM roles
      WHERE role_code <> 'super_admin'
      ORDER BY role_name ASC
    `,
  );

  return result.rows;
}

// ==========================================
// 1. KATEGORI SOP
// ==========================================

export async function getAllSopCategories() {
  const result = await pool.query(`
    SELECT
      c.id,
      c.category_code AS "categoryCode",
      c.category_name AS "categoryName",
      c.description,
      c.sort_order AS "sortOrder",
      c.is_active AS "isActive",
      c.created_at AS "createdAt",
      c.updated_at AS "updatedAt",
      COUNT(s.id) FILTER (
        WHERE s.status <> 'archived'
      )::int AS "documentCount"
    FROM sop_categories c
    LEFT JOIN sops s ON s.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.category_name ASC
  `);

  return result.rows;
}

export async function createSopCategory(data, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        INSERT INTO sop_categories (
          category_code,
          category_name,
          description,
          sort_order,
          created_by,
          updated_by
        )
        VALUES ($1, $2, $3, $4, $5, $5)
        RETURNING
          id,
          category_code AS "categoryCode",
          category_name AS "categoryName",
          description,
          sort_order AS "sortOrder",
          is_active AS "isActive"
      `,
      [
        data.categoryCode,
        data.categoryName,
        data.description ?? null,
        data.sortOrder ?? 0,
        userId,
      ],
    );

    const category = result.rows[0];

    await writeAudit(
      client,
      userId,
      "SOP_CATEGORY_CREATED",
      "sop_categories",
      category.id,
      null,
      category,
      metadata,
    );

    await client.query("COMMIT");
    return category;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function updateSopCategory(
  categoryId,
  data,
  userId,
  metadata = {},
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `
        SELECT *
        FROM sop_categories
        WHERE id = $1
        FOR UPDATE
      `,
      [categoryId],
    );

    if (!existing.rows[0]) {
      throwNotFound("Kategori SOP tidak ditemukan.");
    }

    const oldCategory = existing.rows[0];

    const columns = {
      categoryCode: "category_code",
      categoryName: "category_name",
      description: "description",
      sortOrder: "sort_order",
      isActive: "is_active",
    };

    const updates = [];
    const values = [];

    for (const [key, column] of Object.entries(columns)) {
      if (Object.hasOwn(data, key)) {
        values.push(data[key]);
        updates.push(`${column} = $${values.length}`);
      }
    }

    if (!updates.length) {
      throwBadRequest("Tidak ada perubahan kategori yang dikirim.");
    }

    values.push(userId);
    updates.push(`updated_by = $${values.length}`);
    updates.push("updated_at = NOW()");

    values.push(categoryId);

    const result = await client.query(
      `
        UPDATE sop_categories
        SET ${updates.join(", ")}
        WHERE id = $${values.length}
        RETURNING
          id,
          category_code AS "categoryCode",
          category_name AS "categoryName",
          description,
          sort_order AS "sortOrder",
          is_active AS "isActive",
          updated_at AS "updatedAt"
      `,
      values,
    );

    const category = result.rows[0];

    await writeAudit(
      client,
      userId,
      "SOP_CATEGORY_UPDATED",
      "sop_categories",
      categoryId,
      oldCategory,
      category,
      metadata,
    );

    await client.query("COMMIT");

    return category;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 2. DAFTAR DAN DETAIL SOP
// ==========================================

export async function getAllSops(filters = {}) {
  const {
    search,
    categoryId,
    documentType,
    status,
    page = 1,
    limit = 10,
  } = filters;

  const values = [];
  const conditions = [];

  if (search) {
    values.push(`%${search}%`);
    conditions.push(
      `(s.sop_name ILIKE $${values.length} OR s.sop_code ILIKE $${values.length})`,
    );
  }

  if (categoryId) {
    values.push(categoryId);
    conditions.push(`s.category_id = $${values.length}`);
  }

  if (documentType) {
    values.push(documentType);
    conditions.push(`s.document_type = $${values.length}`);
  }

  if (status) {
    values.push(status);
    conditions.push(`s.status = $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM sops s ${where}`,
    values,
  );

  const total = count.rows[0].total;
  const offset = (page - 1) * limit;

  const result = await pool.query(
    `
      SELECT
        s.id,
        s.category_id AS "categoryId",
        c.category_name AS "categoryName",
        s.sop_code AS "sopCode",
        s.sop_name AS "sopName",
        s.document_type AS "documentType",
        s.description,
        s.status,
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt",
        v.id AS "publishedVersionId",
        v.version_number AS "publishedVersion",
        v.effective_date AS "effectiveDate",
        v.published_at AS "publishedAt"
      FROM sops s
      LEFT JOIN sop_categories c ON c.id = s.category_id
      LEFT JOIN sop_versions v
        ON v.sop_id = s.id
        AND v.status = 'published'
      ${where}
      ORDER BY s.updated_at DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `,
    [...values, limit, offset],
  );

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getSopById(sopId) {
  const result = await pool.query(
    `
      SELECT
        s.id,
        s.category_id AS "categoryId",
        c.category_code AS "categoryCode",
        c.category_name AS "categoryName",
        s.sop_code AS "sopCode",
        s.sop_name AS "sopName",
        s.document_type AS "documentType",
        s.description,
        s.status,
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM sops s
      INNER JOIN sop_categories c ON c.id = s.category_id
      WHERE s.id = $1
      LIMIT 1
    `,
    [sopId],
  );

  if (!result.rows[0]) {
    throwNotFound("Dokumen SOP tidak ditemukan.");
  }

  const [audiences, versionsResult] = await Promise.all([
    pool.query(
      `
        SELECT
          r.id AS "roleId",
          r.role_code AS "roleCode",
          r.role_name AS "roleName"
        FROM sop_audiences sa
        INNER JOIN roles r ON r.id = sa.role_id
        WHERE sa.sop_id = $1
        ORDER BY r.role_name
      `,
      [sopId],
    ),

    pool.query(
      `
        SELECT
          v.id,
          v.version_number AS "versionNumber",
          v.revision_notes AS "revisionNotes",
          v.status,
          v.effective_date AS "effectiveDate",
          v.created_by AS "createdBy",
          v.approved_by AS "approvedBy",
          v.approved_at AS "approvedAt",
          v.published_at AS "publishedAt",
          v.created_at AS "createdAt"
        FROM sop_versions v
        WHERE v.sop_id = $1
        ORDER BY v.version_number DESC
      `,
      [sopId],
    ),
  ]);

  // Ambil seluruh bagian untuk setiap versi.
  const versions = await Promise.all(
    versionsResult.rows.map(async (version) => {
      const sections = await getSopSections(version.id);

      return {
        ...version,
        sections,
      };
    }),
  );

  return {
    ...result.rows[0],
    audiences: audiences.rows,
    versions,
  };
}

// ==========================================
// 3. MEMBUAT SOP
// ==========================================

export async function createSop(data, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const category = await client.query(
      `
        SELECT id
        FROM sop_categories
        WHERE id = $1 AND is_active = TRUE
      `,
      [data.categoryId],
    );

    if (!category.rows[0]) {
      throwBadRequest("Kategori tidak ditemukan atau tidak aktif.");
    }

    const result = await client.query(
      `
        INSERT INTO sops (
          category_id,
          sop_code,
          sop_name,
          document_type,
          description,
          status,
          created_by,
          updated_by
        )
        VALUES ($1, $2, $3, $4, $5, 'draft', $6, $6)
        RETURNING *
      `,
      [
        data.categoryId,
        data.sopCode,
        data.sopName,
        data.documentType,
        data.description ?? null,
        userId,
      ],
    );

    const sop = result.rows[0];

    await writeAudit(
      client,
      userId,
      "SOP_DOCUMENT_CREATED",
      "sops",
      sop.id,
      null,
      sop,
      metadata,
    );

    await client.query("COMMIT");
    return sop;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 4. UPDATE SOP
// ==========================================

export async function updateSop(sopId, data, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!existing.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    const oldSop = existing.rows[0];

    if (oldSop.status === "archived") {
      throwBadRequest("Dokumen yang sudah diarsipkan tidak dapat diubah.");
    }

    if (data.categoryId) {
      const category = await client.query(
        `
          SELECT id
          FROM sop_categories
          WHERE id = $1 AND is_active = TRUE
        `,
        [data.categoryId],
      );

      if (!category.rows[0]) {
        throwBadRequest("Kategori tidak ditemukan atau tidak aktif.");
      }
    }

    const columns = {
      categoryId: "category_id",
      sopCode: "sop_code",
      sopName: "sop_name",
      documentType: "document_type",
      description: "description",
    };

    const updates = [];
    const values = [];

    for (const [key, column] of Object.entries(columns)) {
      if (Object.hasOwn(data, key)) {
        values.push(data[key]);
        updates.push(`${column} = $${values.length}`);
      }
    }

    if (!updates.length) {
      throwBadRequest("Tidak ada perubahan dokumen yang dikirim.");
    }

    values.push(userId);
    updates.push(`updated_by = $${values.length}`);
    updates.push("updated_at = NOW()");

    values.push(sopId);

    const result = await client.query(
      `
        UPDATE sops
        SET ${updates.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
      `,
      values,
    );

    const sop = result.rows[0];

    await writeAudit(
      client,
      userId,
      "SOP_DOCUMENT_UPDATED",
      "sops",
      sopId,
      oldSop,
      sop,
      metadata,
    );

    await client.query("COMMIT");
    return sop;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 5. ROLE PEMBACA SOP
// ==========================================

export async function updateSopAudience(sopId, roleIds, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sop = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!sop.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    if (sop.rows[0].status === "archived") {
      throwBadRequest("SOP yang sudah diarsipkan tidak dapat diubah.");
    }

    // Ambil audience sebelumnya.
    const oldResult = await client.query(
      `
        SELECT
          r.id AS "roleId",
          r.role_code AS "roleCode",
          r.role_name AS "roleName"
        FROM sop_audiences sa
        INNER JOIN roles r ON r.id = sa.role_id
        WHERE sa.sop_id = $1
        ORDER BY r.role_code
      `,
      [sopId],
    );

    // Validasi seluruh role yang dipilih secara dinamis.
    if (roleIds.length > 0) {
      const roleResult = await client.query(
        `
          SELECT id, role_code, role_name
          FROM roles
          WHERE id = ANY($1::uuid[])
        `,
        [roleIds],
      );

      // Pastikan semua ID role benar-benar terdaftar.
      if (roleResult.rowCount !== roleIds.length) {
        throwBadRequest("Ada role pembaca yang tidak ditemukan.");
      }

      // Super Admin memiliki akses khusus dan tidak boleh
      // dimasukkan ke dalam audience SOP.
      const invalidRoles = roleResult.rows.filter(
        (role) => role.role_code === "super_admin",
      );

      if (invalidRoles.length > 0) {
        throwBadRequest(
          "Role Super Admin tidak dapat dimasukkan sebagai audience SOP.",
        );
      }
    }

    // Ganti seluruh audience dalam satu transaksi.
    await client.query(`DELETE FROM sop_audiences WHERE sop_id = $1`, [sopId]);

    if (roleIds.length > 0) {
      await client.query(
        `
          INSERT INTO sop_audiences (
            sop_id,
            role_id,
            created_by
          )
          SELECT $1, role_id, $3
          FROM UNNEST($2::uuid[]) AS role_id
        `,
        [sopId, roleIds, userId],
      );
    }

    const newResult = await client.query(
      `
        SELECT
          r.id AS "roleId",
          r.role_code AS "roleCode",
          r.role_name AS "roleName"
        FROM sop_audiences sa
        INNER JOIN roles r ON r.id = sa.role_id
        WHERE sa.sop_id = $1
        ORDER BY r.role_code
      `,
      [sopId],
    );

    await writeAudit(
      client,
      userId,
      "SOP_AUDIENCE_UPDATED",
      "sops",
      sopId,
      oldResult.rows,
      newResult.rows,
      metadata,
    );

    await client.query("COMMIT");

    return {
      sopId,
      audiences: newResult.rows,
      totalAudience: newResult.rowCount,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 6. MEMBUAT REVISI SOP
// ==========================================

export async function createSopVersion(sopId, data, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sop = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!sop.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    if (sop.rows[0].status === "archived") {
      throwBadRequest("Dokumen SOP sudah diarsipkan.");
    }

    const activeVersion = await client.query(
      `
        SELECT id
        FROM sop_versions
        WHERE sop_id = $1
          AND status = 'draft'
        LIMIT 1
      `,
      [sopId],
    );

    if (activeVersion.rows[0]) {
      throwConflict(
        "Masih ada revisi yang sedang diproses. Selesaikan revisi tersebut terlebih dahulu.",
      );
    }

    const numberResult = await client.query(
      `
        SELECT COALESCE(MAX(version_number), 0) + 1 AS next_version
        FROM sop_versions
        WHERE sop_id = $1
      `,
      [sopId],
    );

    const versionNumber = numberResult.rows[0].next_version;

    const result = await client.query(
      `
        INSERT INTO sop_versions (
          sop_id,
          version_number,
          revision_notes,
          status,
          created_by
        )
        VALUES ($1, $2, $3, 'draft', $4)
        RETURNING *
      `,
      [sopId, versionNumber, data.revisionNotes ?? null, userId],
    );

    const version = result.rows[0];

    await replaceSopSections(client, version.id, data.sections);

    await writeAudit(
      client,
      userId,
      "SOP_VERSION_CREATED",
      "sop_versions",
      version.id,
      null,
      {
        sopId,
        versionNumber,
        revisionNotes: version.revision_notes,
        sections: data.sections,
      },
      metadata,
    );

    await client.query("COMMIT");

    return {
      ...version,
      sections: data.sections,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 7. UPDATE DRAFT REVISI
// ==========================================

export async function updateSopVersion(
  sopId,
  versionId,
  data,
  userId,
  metadata = {},
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sop = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!sop.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    if (sop.rows[0].status === "archived") {
      throwBadRequest("Dokumen SOP sudah diarsipkan.");
    }

    const version = await client.query(
      `
        SELECT *
        FROM sop_versions
        WHERE id = $1 AND sop_id = $2
        FOR UPDATE
      `,
      [versionId, sopId],
    );

    if (!version.rows[0]) {
      throwNotFound("Revisi SOP tidak ditemukan.");
    }

    const oldVersion = version.rows[0];

    if (oldVersion.status !== "draft") {
      throwBadRequest("Hanya revisi berstatus draft yang dapat diubah.");
    }

    if (Object.hasOwn(data, "revisionNotes")) {
      await client.query(
        `
          UPDATE sop_versions
          SET revision_notes = $1
          WHERE id = $2
        `,
        [data.revisionNotes, versionId],
      );
    }

    if (data.sections) {
      await replaceSopSections(client, versionId, data.sections);
    }

    const updated = await getSopVersion(sopId, versionId, client);
    const sections = await getSopSections(versionId, client);

    await writeAudit(
      client,
      userId,
      "SOP_VERSION_UPDATED",
      "sop_versions",
      versionId,
      oldVersion,
      { ...updated, sections },
      metadata,
    );

    await client.query("COMMIT");
    return { ...updated, sections };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 8. TERBITKAN REVISI SOP
// draft -> published
// Versi sebelumnya -> superseded
// ==========================================

export async function publishSopVersion(
  sopId,
  versionId,
  effectiveDate,
  userId,
  metadata = {},
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const sopResult = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!sopResult.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    const sop = sopResult.rows[0];

    if (sop.status === "archived") {
      throwBadRequest("Dokumen SOP sudah diarsipkan.");
    }

    const versionResult = await client.query(
      `
        SELECT *
        FROM sop_versions
        WHERE id = $1 AND sop_id = $2
        FOR UPDATE
      `,
      [versionId, sopId],
    );

    if (!versionResult.rows[0]) {
      throwNotFound("Revisi SOP tidak ditemukan.");
    }

    const version = versionResult.rows[0];

    if (version.status !== "draft") {
      throwBadRequest("Hanya revisi berstatus draft yang dapat diterbitkan.");
    }

    const sections = await getSopSections(versionId, client);

    if (!sections.length) {
      throwBadRequest("Revisi SOP belum memiliki isi.");
    }

    // Simpan versi terbit sebelumnya sebagai riwayat.
    const oldPublished = await client.query(
      `
        UPDATE sop_versions
        SET status = 'superseded'
        WHERE sop_id = $1
          AND status = 'published'
        RETURNING *
      `,
      [sopId],
    );

    // Terbitkan versi baru.
    const published = await client.query(
      `
        UPDATE sop_versions
        SET
          status = 'published',
          effective_date = $1,
          published_at = NOW()
        WHERE id = $2
          AND sop_id = $3
          AND status = 'draft'
        RETURNING *
      `,
      [effectiveDate ?? null, versionId, sopId],
    );

    if (!published.rows[0]) {
      throwConflict("Revisi SOP gagal diterbitkan. Silakan periksa statusnya.");
    }

    // Sinkronkan status dokumen utama.
    await client.query(
      `
        UPDATE sops
        SET
          status = 'published',
          updated_by = $1,
          updated_at = NOW()
        WHERE id = $2
      `,
      [userId, sopId],
    );

    await writeAudit(
      client,
      userId,
      "SOP_VERSION_PUBLISHED",
      "sop_versions",
      versionId,
      {
        previousVersion: version,
        previousPublishedVersions: oldPublished.rows,
      },
      published.rows[0],
      metadata,
    );

    await client.query("COMMIT");

    return {
      ...published.rows[0],
      sections,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
// ==========================================
// 12. ARSIPKAN SOP
// ==========================================

export async function archiveSop(sopId, userId, metadata = {}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT * FROM sops WHERE id = $1 FOR UPDATE`,
      [sopId],
    );

    if (!existing.rows[0]) {
      throwNotFound("Dokumen SOP tidak ditemukan.");
    }

    const oldSop = existing.rows[0];

    if (oldSop.status === "archived") {
      throwConflict("Dokumen SOP sudah diarsipkan.");
    }

    const activeVersion = await client.query(
      `
    SELECT id
    FROM sop_versions
    WHERE sop_id = $1
      AND status = 'draft'
    LIMIT 1
  `,
      [sopId],
    );

    if (activeVersion.rows[0]) {
      throwConflict(
        "Selesaikan proses revisi yang masih berjalan sebelum mengarsipkan SOP.",
      );
    }

    const result = await client.query(
      `
        UPDATE sops
        SET
          status = 'archived',
          updated_by = $1,
          updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `,
      [userId, sopId],
    );

    await writeAudit(
      client,
      userId,
      "SOP_DOCUMENT_ARCHIVED",
      "sops",
      sopId,
      oldSop,
      result.rows[0],
      metadata,
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// 13. DAFTAR SOP UNTUK PEMBACA
// ==========================================

export async function getReaderSops(roleCodes = [], filters = {}, userId) {
  const { search, categoryId, documentType, page = 1, limit = 10 } = filters;

  const values = [roleCodes];

  const conditions = [
    "s.status = 'published'",
    "v.status = 'published'",
    `(
      EXISTS (
        SELECT 1
        FROM sop_audiences sa
        INNER JOIN roles r ON r.id = sa.role_id
        WHERE sa.sop_id = s.id
          AND r.role_code = ANY($1::varchar[])
      )
      OR 'super_admin' = ANY($1::varchar[])
    )`,
  ];

  if (search) {
    values.push(`%${search}%`);
    conditions.push(
      `(s.sop_name ILIKE $${values.length} OR s.sop_code ILIKE $${values.length})`,
    );
  }

  if (categoryId) {
    values.push(categoryId);
    conditions.push(`s.category_id = $${values.length}`);
  }

  if (documentType) {
    values.push(documentType);
    conditions.push(`s.document_type = $${values.length}`);
  }

  const where = `WHERE ${conditions.join(" AND ")}`;

  const count = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      FROM sops s
      INNER JOIN sop_versions v
        ON v.sop_id = s.id
        AND v.status = 'published'
      ${where}
    `,
    values,
  );

  const total = count.rows[0].total;

  const result = await pool.query(
    `
      SELECT
        s.id,
        s.sop_code AS "sopCode",
        s.sop_name AS "sopName",
        s.document_type AS "documentType",
        s.description,
        c.category_name AS "categoryName",
        v.id AS "versionId",
        v.version_number AS "versionNumber",
        v.effective_date AS "effectiveDate",
        v.published_at AS "publishedAt",
        (a.id IS NOT NULL) AS "isAcknowledged",
        a.acknowledged_at AS "acknowledgedAt"
      FROM sops s
      INNER JOIN sop_categories c ON c.id = s.category_id
      INNER JOIN sop_versions v
        ON v.sop_id = s.id
        AND v.status = 'published'
      LEFT JOIN sop_acknowledgements a
        ON a.sop_version_id = v.id
        AND a.user_id = $${values.length + 1}
      ${where}
      ORDER BY c.sort_order, s.sop_name
      LIMIT $${values.length + 2}
      OFFSET $${values.length + 3}
    `,
    [...values, userId, limit, (page - 1) * limit],
  );

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ==========================================
// 14. DETAIL SOP UNTUK PEMBACA
// ==========================================

export async function getReaderSopById(sopId, roleCodes = [], userId) {
  const result = await pool.query(
    `
      SELECT
        s.id,
        s.sop_code AS "sopCode",
        s.sop_name AS "sopName",
        s.document_type AS "documentType",
        s.description,
        c.category_name AS "categoryName",
        v.id AS "versionId",
        v.version_number AS "versionNumber",
        v.revision_notes AS "revisionNotes",
        v.effective_date AS "effectiveDate",
        v.published_at AS "publishedAt",
        (a.id IS NOT NULL) AS "isAcknowledged",
        a.acknowledged_at AS "acknowledgedAt"
      FROM sops s
      INNER JOIN sop_categories c ON c.id = s.category_id
      INNER JOIN sop_versions v
        ON v.sop_id = s.id
        AND v.status = 'published'
      LEFT JOIN sop_acknowledgements a
        ON a.sop_version_id = v.id
        AND a.user_id = $3
      WHERE s.id = $1
        AND s.status = 'published'
        AND (
          EXISTS (
            SELECT 1
            FROM sop_audiences sa
            INNER JOIN roles r ON r.id = sa.role_id
            WHERE sa.sop_id = s.id
              AND r.role_code = ANY($2::varchar[])
          )
          OR 'super_admin' = ANY($2::varchar[])
        )
      LIMIT 1
    `,
    [sopId, roleCodes, userId],
  );

  if (!result.rows[0]) {
    throwNotFound(
      "Dokumen SOP tidak ditemukan atau Anda tidak memiliki akses.",
    );
  }

  const sop = result.rows[0];
  const sections = await getSopSections(sop.versionId);

  return {
    ...sop,
    sections,
  };
}

// ==========================================
// 15. KONFIRMASI TELAH MEMBACA SOP
// ==========================================

export async function acknowledgeSop(
  sopId,
  userId,
  roleCodes = [],
  metadata = {},
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const version = await getPublishedVersionForReader(
      sopId,
      roleCodes,
      client,
    );

    if (!version) {
      throwNotFound(
        "Dokumen SOP tidak ditemukan atau Anda tidak memiliki akses.",
      );
    }

    const inserted = await client.query(
      `
        INSERT INTO sop_acknowledgements (
          sop_version_id,
          user_id
        )
        VALUES ($1, $2)
        ON CONFLICT (sop_version_id, user_id)
        DO NOTHING
        RETURNING *
      `,
      [version.id, userId],
    );

    let acknowledgement = inserted.rows[0];

    if (acknowledgement) {
      await writeAudit(
        client,
        userId,
        "SOP_ACKNOWLEDGED",
        "sop_acknowledgements",
        acknowledgement.id,
        null,
        {
          sopId,
          sopVersionId: version.id,
          versionNumber: version.version_number,
        },
        metadata,
      );
    } else {
      const existing = await client.query(
        `
          SELECT *
          FROM sop_acknowledgements
          WHERE sop_version_id = $1
            AND user_id = $2
          LIMIT 1
        `,
        [version.id, userId],
      );

      acknowledgement = existing.rows[0];
    }

    await client.query("COMMIT");

    return {
      ...acknowledgement,
      sopId,
      versionNumber: version.version_number,
      alreadyAcknowledged: inserted.rowCount === 0,
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
