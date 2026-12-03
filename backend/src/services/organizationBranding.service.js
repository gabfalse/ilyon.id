import { randomUUID, createHash } from "node:crypto";
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { pool } from "../config/database.js";
import { s3, storageBucket } from "../config/storage.js";
import { createAuditLog } from "./auditLog.service.js";

const URL_EXPIRY = 60 * 60;

// ==========================================
// HELPERS
// ==========================================

function generateStorageKey(organizationId, type, extension) {
  return `organization-branding/${organizationId}/${type}/${randomUUID()}.${extension}`;
}

function calculateChecksum(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

async function deleteUploadedObject(storageKey) {
  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: storageBucket,
        Key: storageKey,
      }),
    );
  } catch (error) {
    console.error("Gagal menghapus object branding:", error);
  }
}

// ==========================================
// GET SIGNED URL
// ==========================================

export async function getOrganizationBrandingUrl(storageKey) {
  if (!storageKey) return null;

  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: storageBucket,
      Key: storageKey,
    }),
    { expiresIn: URL_EXPIRY },
  );
}

// ==========================================
// UPLOAD ORGANIZATION BRANDING
// ==========================================

export async function uploadOrganizationBranding({
  organizationId,
  userId,
  type,
  file,
  ipAddress = null,
  userAgent = null,
}) {
  if (!["logo", "favicon"].includes(type)) {
    const error = new Error("Jenis branding tidak valid.");
    error.statusCode = 400;
    throw error;
  }

  if (!file?.buffer || !file.detectedMimeType || !file.detectedExtension) {
    const error = new Error("File branding tidak valid.");
    error.statusCode = 400;
    throw error;
  }

  const storageKey = generateStorageKey(
    organizationId,
    type,
    file.detectedExtension,
  );

  const fileId = randomUUID();
  const checksum = calculateChecksum(file.buffer);

  // Upload object terlebih dahulu.
  await s3.send(
    new PutObjectCommand({
      Bucket: storageBucket,
      Key: storageKey,
      Body: file.buffer,
      ContentType: file.detectedMimeType,
      ContentLength: file.size,
      CacheControl: "private, max-age=3600",
    }),
  );

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const organizationResult = await client.query(
      `SELECT id
       FROM organizations
       WHERE id = $1
       FOR UPDATE`,
      [organizationId],
    );

    if (!organizationResult.rows.length) {
      const error = new Error("Organisasi tidak ditemukan.");
      error.statusCode = 404;
      throw error;
    }

    let oldFileId = null;

    if (type === "logo") {
      const current = await client.query(
        `SELECT logo_file_id
         FROM organization_settings
         WHERE organization_id = $1
         FOR UPDATE`,
        [organizationId],
      );

      if (!current.rows.length) {
        const error = new Error("Pengaturan organisasi tidak ditemukan.");
        error.statusCode = 404;
        throw error;
      }

      oldFileId = current.rows[0].logo_file_id;
    } else {
      const current = await client.query(
        `SELECT favicon_file_id
         FROM organization_branding
         WHERE organization_id = $1
         FOR UPDATE`,
        [organizationId],
      );

      if (!current.rows.length) {
        const error = new Error("Pengaturan branding belum tersedia.");
        error.statusCode = 404;
        throw error;
      }

      oldFileId = current.rows[0].favicon_file_id;
    }

    await client.query(
      `INSERT INTO files (
        id,
        uploaded_by,
        storage_provider,
        storage_key,
        file_url,
        original_file_name,
        stored_file_name,
        mime_type,
        file_size_bytes,
        checksum_sha256,
        is_private
      )
      VALUES ($1, $2, 'neon', $3, NULL, $4, $5, $6, $7, $8, TRUE)`,
      [
        fileId,
        userId,
        storageKey,
        file.originalname,
        storageKey.split("/").pop(),
        file.detectedMimeType,
        file.size,
        checksum,
      ],
    );

    if (type === "logo") {
      await client.query(
        `UPDATE organization_settings
         SET logo_file_id = $1,
             updated_at = NOW()
         WHERE organization_id = $2`,
        [fileId, organizationId],
      );
    } else {
      await client.query(
        `UPDATE organization_branding
         SET favicon_file_id = $1,
             updated_at = NOW()
         WHERE organization_id = $2`,
        [fileId, organizationId],
      );
    }

    await createAuditLog(
      {
        userId,
        action:
          type === "logo"
            ? "ORGANIZATION_LOGO_UPDATED"
            : "ORGANIZATION_FAVICON_UPDATED",
        entityTable:
          type === "logo" ? "organization_settings" : "organization_branding",
        entityId: organizationId,
        oldValues: { fileId: oldFileId },
        newValues: { fileId },
        ipAddress,
        userAgent,
      },
      client,
    );

    await client.query("COMMIT");

    return {
      fileId,
      storageKey,
      type,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    await deleteUploadedObject(storageKey);
    throw error;
  } finally {
    client.release();
  }
}
