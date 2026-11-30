import { z } from "zod";

import {
  getParentStudentProfile,
  createStudentProfileChangeRequest,
  getParentStudentProfileChangeRequests,
  getAllStudentProfileChangeRequests,
  approveStudentProfileChangeRequest,
  rejectStudentProfileChangeRequest,
} from "../services/editStudent.service.js";

// ==========================================
// HELPER: VALIDATE UUID
// ==========================================

const zIsValidUuid = (value) => z.string().uuid().safeParse(value).success;

// ==========================================
// HELPER: ADMIN ACCESS
// ==========================================

function getStudentAdminAccess(req) {
  // Pastikan sesi pengguna tersedia.
  if (!req.user?.id) {
    const error = new Error("Sesi pengguna tidak ditemukan.");
    error.statusCode = 401;
    throw error;
  }

  const roles = Array.isArray(req.user.roles) ? req.user.roles : [];

  // Super admin memiliki akses lintas cabang.
  const isSuperAdmin = roles.some((role) => role?.roleCode === "super_admin");

  if (isSuperAdmin) {
    return {
      isSuperAdmin: true,
      branchIds: [],
      activeBranchId: null,
    };
  }

  // Ambil seluruh cabang yang menjadi penugasan branch admin.
  const branchIds = [
    ...new Set(
      roles
        .filter((role) => role?.roleCode === "branch_admin")
        .map((role) => role.branchId)
        .filter(
          (branchId) => typeof branchId === "string" && branchId.trim() !== "",
        ),
    ),
  ];

  if (branchIds.length === 0) {
    const error = new Error("Anda tidak memiliki penugasan cabang yang aktif.");
    error.statusCode = 403;
    throw error;
  }

  // Branch admin wajib memilih cabang aktif.
  const activeBranchId = req.activeBranchId ?? null;

  if (!activeBranchId) {
    const error = new Error("Silakan pilih cabang aktif terlebih dahulu.");
    error.statusCode = 400;
    throw error;
  }

  // Pastikan cabang aktif termasuk penugasan admin.
  if (!branchIds.includes(activeBranchId)) {
    const error = new Error("Cabang aktif tidak termasuk penugasan Anda.");
    error.statusCode = 403;
    throw error;
  }

  return {
    isSuperAdmin: false,
    branchIds,
    activeBranchId,
  };
}

// ==========================================
// HELPER: AUDIT CONTEXT
// ==========================================

function getAuditContext(req) {
  if (!req.user?.id) {
    const error = new Error("Identitas admin tidak ditemukan.");
    error.statusCode = 401;
    throw error;
  }

  return {
    assignedBy: req.user.id,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") || null,
  };
}

// ==========================================
// GET: DETAIL PROFIL SISWA MILIK USER
// ==========================================

export async function getMyParentStudentProfile(req, res, next) {
  try {
    const studentId = String(req.params.studentId || "").trim();

    if (!zIsValidUuid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "ID siswa tidak valid.",
      });
    }

    const profile = await getParentStudentProfile(req.user.id, studentId);

    return res.status(200).json({
      success: true,
      message: "Profil siswa berhasil diambil.",
      data: profile,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// POST: USER MENGAJUKAN PERUBAHAN PROFIL
// ==========================================

export async function submitStudentProfileChangeRequest(req, res, next) {
  try {
    const studentId = String(req.params.studentId || "").trim();

    if (!zIsValidUuid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "ID siswa tidak valid.",
      });
    }

    const result = await createStudentProfileChangeRequest(
      req.user.id,
      studentId,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: result.message,
      data: result.request,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// GET: RIWAYAT PENGAJUAN PERUBAHAN PROFIL USER
// ==========================================

export async function getMyStudentProfileChangeRequests(req, res, next) {
  try {
    const requests = await getParentStudentProfileChangeRequests(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Riwayat perubahan profil siswa berhasil diambil.",
      data: requests,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// GET: ADMIN LIST PENGAJUAN PERUBAHAN PROFIL
// ==========================================

export async function listStudentProfileChangeRequests(req, res, next) {
  try {
    const access = getStudentAdminAccess(req);

    const requests = await getAllStudentProfileChangeRequests(access);

    return res.status(200).json({
      success: true,
      message: "Daftar pengajuan perubahan profil berhasil diambil.",
      data: requests,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// POST: ADMIN MENYETUJUI PERUBAHAN PROFIL
// ==========================================

export async function approveStudentProfileChangeRequestController(
  req,
  res,
  next,
) {
  try {
    const requestId = String(req.params.requestId || "").trim();

    if (!zIsValidUuid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "ID pengajuan tidak valid.",
      });
    }

    const access = getStudentAdminAccess(req);
    const auditContext = getAuditContext(req);

    const result = await approveStudentProfileChangeRequest(requestId, {
      ...access,
      ...auditContext,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// POST: ADMIN MENOLAK PERUBAHAN PROFIL
// ==========================================

export async function rejectStudentProfileChangeRequestController(
  req,
  res,
  next,
) {
  try {
    const requestId = String(req.params.requestId || "").trim();

    if (!zIsValidUuid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "ID pengajuan tidak valid.",
      });
    }

    // Validasi alasan penolakan.
    const reviewNotes = req.body?.reviewNotes;

    if (
      typeof reviewNotes !== "string" ||
      !reviewNotes.trim() ||
      reviewNotes.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Alasan penolakan wajib diisi dan maksimal 1000 karakter.",
      });
    }

    const access = getStudentAdminAccess(req);
    const auditContext = getAuditContext(req);

    const result = await rejectStudentProfileChangeRequest(
      requestId,
      reviewNotes,
      {
        ...access,
        ...auditContext,
      },
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.request,
    });
  } catch (error) {
    return next(error);
  }
}
