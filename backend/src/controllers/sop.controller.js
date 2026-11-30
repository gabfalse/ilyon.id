import {
  getAllSopCategories,
  createSopCategory,
  updateSopCategory,
  getAllSops,
  getSopById,
  createSop,
  updateSop,
  updateSopAudience,
  getSopAudienceRoles,
  createSopVersion,
  updateSopVersion,
  publishSopVersion,
  archiveSop,
  getReaderSops,
  getReaderSopById,
  acknowledgeSop,
} from "../services/sop.service.js";

// ==========================================
// HELPER
// ==========================================

function getMetadata(req) {
  return {
    ipAddress: req.ip || null,
    userAgent: req.get("user-agent") || null,
  };
}

function getUserRoleCodes(req) {
  if (!Array.isArray(req.user?.roles)) {
    return [];
  }

  return req.user.roles
    .map((role) => {
      if (typeof role === "string") {
        return role;
      }

      return role?.roleCode || null;
    })
    .filter(Boolean);
}

function getValidatedQuery(req) {
  return req.validated?.query ?? req.query;
}

// ==========================================
// 1. KATEGORI SOP
// ==========================================

export async function listSopCategories(req, res, next) {
  try {
    const data = await getAllSopCategories();

    return res.status(200).json({
      success: true,
      message: "Daftar kategori SOP berhasil diambil.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createSopCategoryController(req, res, next) {
  try {
    const data = await createSopCategory(
      req.body,
      req.user.id,
      getMetadata(req),
    );

    return res.status(201).json({
      success: true,
      message: "Kategori SOP berhasil dibuat.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateSopCategoryController(req, res, next) {
  try {
    const data = await updateSopCategory(
      req.params.id,
      req.body,
      req.user.id,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Kategori SOP berhasil diperbarui.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 2. DOKUMEN SOP - MANAGEMENT
// ==========================================

export async function listSops(req, res, next) {
  try {
    const result = await getAllSops(getValidatedQuery(req));

    return res.status(200).json({
      success: true,
      message: "Daftar dokumen SOP berhasil diambil.",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getSopDetail(req, res, next) {
  try {
    const data = await getSopById(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Detail dokumen SOP berhasil diambil.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createSopController(req, res, next) {
  try {
    const data = await createSop(req.body, req.user.id, getMetadata(req));

    return res.status(201).json({
      success: true,
      message: "Dokumen SOP berhasil dibuat.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateSopController(req, res, next) {
  try {
    const data = await updateSop(
      req.params.id,
      req.body,
      req.user.id,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Dokumen SOP berhasil diperbarui.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 3. HAK AKSES PEMBACA SOP
// ==========================================

export async function updateSopAudienceController(req, res, next) {
  try {
    const data = await updateSopAudience(
      req.params.id,
      req.body.roleIds,
      req.user.id,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Hak akses pembaca SOP berhasil diperbarui.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 4. DAFTAR ROLE PEMBACA SOP
// ==========================================

export async function listSopAudienceRoles(req, res, next) {
  try {
    const data = await getSopAudienceRoles();

    return res.status(200).json({
      success: true,
      message: "Daftar role pembaca SOP berhasil diambil.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 5. REVISI SOP
// ==========================================

export async function createSopVersionController(req, res, next) {
  try {
    const data = await createSopVersion(
      req.params.id,
      req.body,
      req.user.id,
      getMetadata(req),
    );

    return res.status(201).json({
      success: true,
      message: "Revisi SOP berhasil dibuat.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateSopVersionController(req, res, next) {
  try {
    const data = await updateSopVersion(
      req.params.id,
      req.params.versionId,
      req.body,
      req.user.id,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Revisi SOP berhasil diperbarui.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 6. PUBLIKASI SOP
// SUPER ADMIN LANGSUNG MEMPUBLIKASIKAN
// ==========================================

export async function publishSopVersionController(req, res, next) {
  try {
    const data = await publishSopVersion(
      req.params.id,
      req.params.versionId,
      req.body.effectiveDate,
      req.user.id,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Dokumen SOP berhasil diterbitkan.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 7. ARSIP SOP
// ==========================================

export async function archiveSopController(req, res, next) {
  try {
    const data = await archiveSop(req.params.id, req.user.id, getMetadata(req));

    return res.status(200).json({
      success: true,
      message: "Dokumen SOP berhasil diarsipkan.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 8. PEMBACA SOP
// ==========================================

export async function listReaderSops(req, res, next) {
  try {
    const roleCodes = getUserRoleCodes(req);

    const result = await getReaderSops(
      roleCodes,
      getValidatedQuery(req),
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Daftar SOP berhasil diambil.",
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getReaderSopDetail(req, res, next) {
  try {
    const roleCodes = getUserRoleCodes(req);

    const data = await getReaderSopById(req.params.id, roleCodes, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Detail SOP berhasil diambil.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// 9. KONFIRMASI MEMBACA SOP
// ==========================================

export async function acknowledgeReaderSop(req, res, next) {
  try {
    const roleCodes = getUserRoleCodes(req);

    const data = await acknowledgeSop(
      req.params.id,
      req.user.id,
      roleCodes,
      getMetadata(req),
    );

    return res.status(200).json({
      success: true,
      message: "Konfirmasi membaca SOP berhasil disimpan.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}
