import { z } from "zod";
import { pool } from "../config/database.js";
import { createAuditLog } from "./auditLog.service.js";

// ==========================================
// STUDENT PROFILE FIELD MAPPING
// ==========================================

const STUDENT_PROFILE_COLUMNS = {
  full_name: "full_name",
  nickname: "nickname",
  gender: "gender",
  birth_date: "birth_date",
  school_name: "school_name",
  school_grade: "school_grade",
  school_dismissal_time: "school_dismissal_time",
  address: "address",
  city: "city",
  province: "province",
  student_phone: "student_phone",
  parent_phone: "parent_phone",
};

const STUDENT_PROFILE_RETURN_FIELDS = {
  full_name: "fullName",
  nickname: "nickname",
  gender: "gender",
  birth_date: "birthDate",
  school_name: "schoolName",
  school_grade: "schoolGrade",
  school_dismissal_time: "schoolDismissalTime",
  address: "address",
  city: "city",
  province: "province",
  student_phone: "studentPhone",
  parent_phone: "parentPhone",
};

// ==========================================
// VALIDATION SCHEMA
// ==========================================

const nullableText = (max = 500) => z.string().trim().max(max).nullable();

function isValidDate(value) {
  if (typeof value !== "string") return false;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const requestedDataSchema = z
  .object({
    full_name: z.string().trim().min(1).max(180).optional(),

    nickname: nullableText(100).optional(),

    // Mengikuti students_gender_check di database.
    gender: z
      .enum(["male", "female", "other", "unspecified"])
      .nullable()
      .optional(),

    birth_date: z
      .string()
      .refine(isValidDate, "Format tanggal lahir harus YYYY-MM-DD.")
      .nullable()
      .optional(),

    school_name: nullableText(180).optional(),

    // school_grade bertipe VARCHAR(80).
    school_grade: z.string().trim().max(80).nullable().optional(),

    // Mengikuti tipe TIME WITHOUT TIME ZONE.
    school_dismissal_time: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/,
        "Format jam pulang tidak valid.",
      )
      .nullable()
      .optional(),

    address: nullableText(2000).optional(),
    city: nullableText(100).optional(),
    province: nullableText(100).optional(),
    student_phone: nullableText(40).optional(),
    parent_phone: nullableText(40).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Minimal satu field perubahan harus diisi.",
  );

// ==========================================
// ERROR HELPER
// ==========================================

function throwError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  throw error;
}

// ==========================================
// VALIDATE REQUESTED DATA
// ==========================================

function validateRequestedData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throwError("Data perubahan profil siswa tidak valid.");
  }

  const result = requestedDataSchema.safeParse(data);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => {
        const field = issue.path.length ? `${issue.path.join(".")}: ` : "";

        return `${field}${issue.message}`;
      })
      .join(" ");

    throwError(message);
  }

  return result.data;
}

// ==========================================
// ACCESS CONTROL
// ==========================================

function validateAdminAccess(access = {}) {
  if (access.isSuperAdmin === true) {
    return {
      isSuperAdmin: true,
      activeBranchId: null,
    };
  }

  const branchIds = [
    ...new Set(
      (Array.isArray(access.branchIds) ? access.branchIds : []).filter(
        (id) => typeof id === "string" && id.trim() !== "",
      ),
    ),
  ];

  if (branchIds.length === 0) {
    throwError(
      "Anda tidak memiliki cakupan cabang untuk mengakses pengajuan.",
      403,
    );
  }

  const activeBranchId = access.activeBranchId ?? null;

  if (!activeBranchId) {
    throwError("Silakan pilih cabang aktif terlebih dahulu.", 400);
  }

  if (!branchIds.includes(activeBranchId)) {
    throwError("Cabang aktif tidak termasuk penugasan Anda.", 403);
  }

  return {
    isSuperAdmin: false,
    activeBranchId,
  };
}

// ==========================================
// HELPER: VALIDATE BRANCH ACCESS
// ==========================================

function assertStudentBranchAccess(student, access) {
  if (!access.isSuperAdmin && student.branchId !== access.activeBranchId) {
    throwError("Pengajuan berada di luar cabang aktif Anda.", 403);
  }
}

// ==========================================
// HELPER: AUDIT CONTEXT
// ==========================================

function getAuditContext(rawAccess = {}) {
  const assignedBy = rawAccess.assignedBy;

  if (!assignedBy) {
    throwError("Identitas admin tidak ditemukan.", 401);
  }

  return {
    assignedBy,
    ipAddress: rawAccess.ipAddress ?? null,
    userAgent: rawAccess.userAgent ?? null,
  };
}

// ==========================================
// GET PARENT STUDENT PROFILE
// ==========================================

export async function getParentStudentProfile(userId, studentId) {
  const result = await pool.query(
    `
      SELECT
        s.id,
        s.student_code AS "studentCode",
        s.full_name AS "fullName",
        s.nickname,
        s.gender,
        s.birth_date AS "birthDate",
        s.school_name AS "schoolName",
        s.school_grade AS "schoolGrade",
        s.school_dismissal_time AS "schoolDismissalTime",
        s.address,
        s.city,
        s.province,
        s.student_phone AS "studentPhone",
        s.parent_phone AS "parentPhone",
        s.status,
        s.primary_branch_id AS "branchId",
        b.branch_name AS "branchName",
        sp.relationship_label AS "relationshipLabel",
        sp.is_primary_contact AS "isPrimaryContact"

      FROM student_parents sp

      INNER JOIN students s
        ON s.id = sp.student_id

      LEFT JOIN branches b
        ON b.id = s.primary_branch_id

      WHERE sp.user_id = $1
        AND sp.student_id = $2
        AND s.deleted_at IS NULL

      LIMIT 1
    `,
    [userId, studentId],
  );

  if (result.rowCount === 0) {
    throwError(
      "Data anak tidak ditemukan atau tidak terhubung dengan akun Anda.",
      404,
    );
  }

  return result.rows[0];
}

// ==========================================
// CREATE STUDENT PROFILE CHANGE REQUEST
// ==========================================

export async function createStudentProfileChangeRequest(
  userId,
  studentId,
  requestedData,
) {
  const validatedData = validateRequestedData(requestedData);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Pastikan akun masih terhubung dengan siswa.
    // Kunci relasi dan siswa agar relasi tidak dihapus
    // ketika pengajuan sedang dibuat.

    const studentResult = await client.query(
      `
        SELECT
          s.id,
          s.full_name AS "fullName",
          s.primary_branch_id AS "branchId"

        FROM student_parents sp

        INNER JOIN students s
          ON s.id = sp.student_id

        WHERE sp.user_id = $1
          AND sp.student_id = $2
          AND s.deleted_at IS NULL

        FOR UPDATE OF sp, s
      `,
      [userId, studentId],
    );

    if (studentResult.rowCount === 0) {
      throwError(
        "Data anak tidak ditemukan atau tidak terhubung dengan akun Anda.",
        404,
      );
    }

    // 2. Simpan pengajuan.
    const requestResult = await client.query(
      `
        INSERT INTO student_profile_change_requests (
          student_id,
          requested_by_user_id,
          requested_data,
          status
        )
        VALUES ($1, $2, $3::jsonb, 'pending')

        RETURNING
          id,
          student_id AS "studentId",
          requested_by_user_id AS "requestedByUserId",
          requested_data AS "requestedData",
          status,
          created_at AS "createdAt"
      `,
      [studentId, userId, JSON.stringify(validatedData)],
    );

    await client.query("COMMIT");

    return {
      request: requestResult.rows[0],
      message: "Pengajuan perubahan profil siswa berhasil dikirim.",
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    if (
      error.code === "23505" &&
      error.constraint === "uq_student_profile_change_pending"
    ) {
      throwError(
        "Masih ada pengajuan perubahan profil siswa yang menunggu pemeriksaan.",
        409,
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// GET PARENT STUDENT PROFILE CHANGE REQUESTS
// ==========================================

export async function getParentStudentProfileChangeRequests(userId) {
  const result = await pool.query(
    `
      SELECT
        r.id,
        r.student_id AS "studentId",
        s.student_code AS "studentCode",
        s.full_name AS "studentName",
        r.requested_data AS "requestedData",
        r.status,
        r.review_notes AS "reviewNotes",
        r.reviewed_at AS "reviewedAt",
        reviewer.full_name AS "reviewedByName",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"

      FROM student_profile_change_requests r

      INNER JOIN students s
        ON s.id = r.student_id

      LEFT JOIN users reviewer
        ON reviewer.id = r.reviewed_by_user_id

      WHERE r.requested_by_user_id = $1

      ORDER BY r.created_at DESC
    `,
    [userId],
  );

  return result.rows;
}

// ==========================================
// GET ALL STUDENT PROFILE CHANGE REQUESTS
// ADMIN
// ==========================================

export async function getAllStudentProfileChangeRequests(rawAccess = {}) {
  const access = validateAdminAccess(rawAccess);

  const values = [];
  let branchCondition = "";

  if (!access.isSuperAdmin) {
    values.push(access.activeBranchId);
    branchCondition = "AND s.primary_branch_id = $1";
  }

  const result = await pool.query(
    `
      SELECT
        r.id,
        r.student_id AS "studentId",
        s.student_code AS "studentCode",
        s.full_name AS "studentName",
        s.primary_branch_id AS "branchId",
        b.branch_name AS "branchName",

        r.requested_by_user_id AS "requestedByUserId",
        requester.full_name AS "requesterName",
        requester.phone AS "requesterPhone",
        requester.email AS "requesterEmail",

        r.requested_data AS "requestedData",

        jsonb_build_object(
          'full_name', s.full_name,
          'nickname', s.nickname,
          'gender', s.gender,
          'birth_date', s.birth_date,
          'school_name', s.school_name,
          'school_grade', s.school_grade,
          'school_dismissal_time', s.school_dismissal_time,
          'address', s.address,
          'city', s.city,
          'province', s.province,
          'student_phone', s.student_phone,
          'parent_phone', s.parent_phone
        ) AS "currentData",

        r.status,
        r.review_notes AS "reviewNotes",
        r.reviewed_by_user_id AS "reviewedByUserId",
        reviewer.full_name AS "reviewedByName",
        r.reviewed_at AS "reviewedAt",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"

      FROM student_profile_change_requests r

      INNER JOIN students s
        ON s.id = r.student_id

      INNER JOIN users requester
        ON requester.id = r.requested_by_user_id

      LEFT JOIN users reviewer
        ON reviewer.id = r.reviewed_by_user_id

      LEFT JOIN branches b
        ON b.id = s.primary_branch_id

      WHERE s.deleted_at IS NULL
        ${branchCondition}

      ORDER BY
        CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
        r.created_at DESC
    `,
    values,
  );

  return result.rows;
}

// ==========================================
// APPROVE STUDENT PROFILE CHANGE REQUEST
// ==========================================

export async function approveStudentProfileChangeRequest(
  requestId,
  rawAccess = {},
) {
  const access = validateAdminAccess(rawAccess);
  const auditContext = getAuditContext(rawAccess);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Kunci pengajuan.

    const requestResult = await client.query(
      `
        SELECT
          id,
          student_id AS "studentId",
          requested_by_user_id AS "requestedByUserId",
          requested_data AS "requestedData",
          status

        FROM student_profile_change_requests

        WHERE id = $1

        FOR UPDATE
      `,
      [requestId],
    );

    if (requestResult.rowCount === 0) {
      throwError("Pengajuan perubahan profil siswa tidak ditemukan.", 404);
    }

    const request = requestResult.rows[0];

    if (request.status !== "pending") {
      throwError("Pengajuan ini sudah diproses sebelumnya.", 409);
    }

    // 2. Validasi ulang data JSONB.
    const validatedData = validateRequestedData(request.requestedData);

    // 3. Kunci data siswa.

    const studentResult = await client.query(
      `
        SELECT
          id,
          primary_branch_id AS "branchId",
          full_name AS "fullName",
          nickname,
          gender,
          birth_date AS "birthDate",
          school_name AS "schoolName",
          school_grade AS "schoolGrade",
          school_dismissal_time AS "schoolDismissalTime",
          address,
          city,
          province,
          student_phone AS "studentPhone",
          parent_phone AS "parentPhone"

        FROM students

        WHERE id = $1
          AND deleted_at IS NULL

        FOR UPDATE
      `,
      [request.studentId],
    );

    if (studentResult.rowCount === 0) {
      throwError("Data siswa tidak ditemukan atau sudah tidak tersedia.", 404);
    }

    const student = studentResult.rows[0];

    // 4. Validasi cakupan cabang.

    assertStudentBranchAccess(student, access);

    // 5. Susun UPDATE berdasarkan mapping statis.

    const values = [request.studentId];
    const assignments = [];

    for (const [column, value] of Object.entries(validatedData)) {
      const databaseColumn = STUDENT_PROFILE_COLUMNS[column];

      if (!databaseColumn) {
        throwError(`Field perubahan tidak diizinkan: ${column}.`);
      }

      values.push(value);
      assignments.push(`${databaseColumn} = $${values.length}`);
    }

    assignments.push("updated_at = NOW()");

    // 6. Terapkan perubahan profil siswa.

    const updatedStudentResult = await client.query(
      `
        UPDATE students

        SET ${assignments.join(", ")}

        WHERE id = $1
          AND deleted_at IS NULL

        RETURNING
          id,
          student_code AS "studentCode",
          full_name AS "fullName",
          nickname,
          gender,
          birth_date AS "birthDate",
          school_name AS "schoolName",
          school_grade AS "schoolGrade",
          school_dismissal_time AS "schoolDismissalTime",
          address,
          city,
          province,
          student_phone AS "studentPhone",
          parent_phone AS "parentPhone",
          updated_at AS "updatedAt"
      `,
      values,
    );

    if (updatedStudentResult.rowCount === 0) {
      throwError("Data siswa gagal diperbarui.", 409);
    }

    // 7. Update status pengajuan.

    const updatedRequestResult = await client.query(
      `
        UPDATE student_profile_change_requests

        SET
          status = 'approved',
          reviewed_by_user_id = $2,
          reviewed_at = NOW(),
          updated_at = NOW()

        WHERE id = $1
          AND status = 'pending'

        RETURNING
          id,
          student_id AS "studentId",
          requested_by_user_id AS "requestedByUserId",
          requested_data AS "requestedData",
          status,
          reviewed_by_user_id AS "reviewedByUserId",
          reviewed_at AS "reviewedAt"
      `,
      [requestId, auditContext.assignedBy],
    );

    if (updatedRequestResult.rowCount === 0) {
      throwError("Status pengajuan berubah. Silakan periksa kembali.", 409);
    }

    // 8. Audit log dalam transaksi yang sama.

    const oldChangedValues = {};
    const newChangedValues = {};

    const updatedStudent = updatedStudentResult.rows[0];

    for (const column of Object.keys(validatedData)) {
      const returnField = STUDENT_PROFILE_RETURN_FIELDS[column];

      if (!returnField) {
        throwError(`Field audit tidak ditemukan: ${column}.`);
      }

      oldChangedValues[column] = student[returnField];
      newChangedValues[column] = updatedStudent[returnField];
    }

    await createAuditLog(
      {
        userId: auditContext.assignedBy,
        branchId: student.branchId,
        action: "UPDATE",
        entityTable: "student_profile_change_requests",
        entityId: requestId,
        oldValues: {
          status: "pending",
          studentId: request.studentId,
          studentData: oldChangedValues,
        },
        newValues: {
          status: "approved",
          studentId: request.studentId,
          requestedByUserId: request.requestedByUserId,
          requestedData: newChangedValues,
        },
        ipAddress: auditContext.ipAddress,
        userAgent: auditContext.userAgent,
      },
      client,
    );

    await client.query("COMMIT");

    return {
      request: updatedRequestResult.rows[0],
      student: updatedStudentResult.rows[0],
      message: "Perubahan profil siswa berhasil disetujui.",
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// ==========================================
// REJECT STUDENT PROFILE CHANGE REQUEST
// ==========================================

export async function rejectStudentProfileChangeRequest(
  requestId,
  reviewNotes,
  rawAccess = {},
) {
  const access = validateAdminAccess(rawAccess);
  const auditContext = getAuditContext(rawAccess);

  const notes = typeof reviewNotes === "string" ? reviewNotes.trim() : "";

  if (!notes || notes.length > 1000) {
    throwError("Alasan penolakan wajib diisi dan maksimal 1000 karakter.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Kunci pengajuan.

    const requestResult = await client.query(
      `
        SELECT
          id,
          student_id AS "studentId",
          requested_by_user_id AS "requestedByUserId",
          status

        FROM student_profile_change_requests

        WHERE id = $1

        FOR UPDATE
      `,
      [requestId],
    );

    if (requestResult.rowCount === 0) {
      throwError("Pengajuan perubahan profil siswa tidak ditemukan.", 404);
    }

    const request = requestResult.rows[0];

    if (request.status !== "pending") {
      throwError("Pengajuan ini sudah diproses sebelumnya.", 409);
    }

    // 2. Kunci dan validasi siswa.

    const studentResult = await client.query(
      `
        SELECT
          id,
          primary_branch_id AS "branchId"

        FROM students

        WHERE id = $1
          AND deleted_at IS NULL

        FOR UPDATE
      `,
      [request.studentId],
    );

    if (studentResult.rowCount === 0) {
      throwError("Data siswa tidak ditemukan atau sudah tidak tersedia.", 404);
    }

    const student = studentResult.rows[0];

    // 3. Validasi cabang.

    assertStudentBranchAccess(student, access);

    // 4. Update status pengajuan.

    const updatedResult = await client.query(
      `
        UPDATE student_profile_change_requests

        SET
          status = 'rejected',
          reviewed_by_user_id = $2,
          review_notes = $3,
          reviewed_at = NOW(),
          updated_at = NOW()

        WHERE id = $1
          AND status = 'pending'

        RETURNING
          id,
          student_id AS "studentId",
          requested_by_user_id AS "requestedByUserId",
          status,
          review_notes AS "reviewNotes",
          reviewed_by_user_id AS "reviewedByUserId",
          reviewed_at AS "reviewedAt"
      `,
      [requestId, auditContext.assignedBy, notes],
    );

    if (updatedResult.rowCount === 0) {
      throwError("Status pengajuan berubah. Silakan periksa kembali.", 409);
    }

    // 5. Audit log dalam transaksi yang sama.

    await createAuditLog(
      {
        userId: auditContext.assignedBy,
        branchId: student.branchId,
        action: "UPDATE",
        entityTable: "student_profile_change_requests",
        entityId: requestId,
        oldValues: {
          status: "pending",
          studentId: request.studentId,
        },
        newValues: {
          status: "rejected",
          studentId: request.studentId,
          requestedByUserId: request.requestedByUserId,
          reviewNotes: notes,
        },
        ipAddress: auditContext.ipAddress,
        userAgent: auditContext.userAgent,
      },
      client,
    );

    await client.query("COMMIT");

    return {
      request: updatedResult.rows[0],
      message: "Pengajuan perubahan profil siswa berhasil ditolak.",
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
