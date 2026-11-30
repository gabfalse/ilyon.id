import { Router } from "express";
import { z } from "zod";

import {
  listTutors,
  detailTutor,
  storeTutor,
  updateTutorController,
  updateTutorStatusController,
  getMyTutorProfile,
  getMyTutorStudentsController,
  getMyTutorStudentDetailController,
} from "../controllers/tutor.controller.js";

import {
  getMyTutorLearningSubjectsController,
  createMyTutorLearningSessionController,
  getMyTutorDailyAttendanceController,
  updateMyTutorAttendanceController,
} from "../controllers/tutorLearning.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  verifyOrigin,
  verifyCsrfToken,
} from "../middlewares/csrf.middleware.js";

import {
  createTutorSchema,
  updateTutorSchema,
} from "../validators/tutor.validator.js";

const router = Router();

// ==========================================
// VALIDATION HELPERS
// ==========================================

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Data yang dikirim tidak valid.",
        errors: result.error.issues,
      });
    }

    req.body = result.data;
    next();
  };
}

function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Parameter tidak valid.",
        errors: result.error.issues,
      });
    }

    req.params = result.data;
    next();
  };
}

// ==========================================
// TUTOR LEARNING VALIDATION
// ==========================================

const tutorLearningSessionSchema = z
  .object({
    sessionDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal sesi tidak valid.")
      .refine((value) => {
        const date = new Date(`${value}T00:00:00.000Z`);

        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === value
        );
      }, "Tanggal sesi tidak valid.")
      .optional(),

    startTime: z.string().nullable().optional(),
    endTime: z.string().nullable().optional(),

    sessionType: z
      .enum([
        "scheduled",
        "clinic",
        "private",
        "small_group",
        "makeup",
        "other",
      ])
      .optional(),

    notes: z.string().nullable().optional(),

    students: z
      .array(
        z.object({
          studentId: z.uuid("ID siswa tidak valid."),

          attendanceStatus: z.enum([
            "present",
            "late",
            "sick",
            "permission",
            "absent",
          ]),

          attendanceNote: z.string().nullable().optional(),
          checkInAt: z.string().nullable().optional(),
          checkOutAt: z.string().nullable().optional(),

          subjectId: z.uuid().nullable().optional(),
          materialId: z.uuid().nullable().optional(),

          topic: z.string().nullable().optional(),
          activityNotes: z.string().nullable().optional(),
          strengths: z.string().nullable().optional(),
          difficulties: z.string().nullable().optional(),
          followUp: z.string().nullable().optional(),

          score: z.number().finite().min(0).nullable().optional(),
          maxScore: z.number().finite().positive().nullable().optional(),
        }),
      )
      .length(1, "Satu kali penyimpanan hanya untuk satu siswa."),
  })
  .superRefine((data, ctx) => {
    // ==========================================
    // VALIDASI JENIS KEGIATAN OTHER
    // ==========================================

    if (data.sessionType === "other") {
      const match = String(data.notes || "").match(
        /Jenis kegiatan:\s*([^\n]+)/i,
      );

      if (!match || !match[1].trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["notes"],
          message: "Keterangan jenis kegiatan wajib diisi.",
        });
      }
    }

    // ==========================================
    // VALIDASI LAPORAN BELAJAR
    // ==========================================

    data.students.forEach((student, index) => {
      const requiresReport = ["present", "late"].includes(
        student.attendanceStatus,
      );

      if (!requiresReport) return;

      if (!student.subjectId) {
        ctx.addIssue({
          code: "custom",
          path: ["students", index, "subjectId"],
          message: "Mata pelajaran wajib dipilih.",
        });
      }

      if (!String(student.topic || "").trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["students", index, "topic"],
          message: "Topik pembelajaran wajib diisi.",
        });
      }

      if (
        student.score !== undefined &&
        student.score !== null &&
        (student.maxScore === undefined || student.maxScore === null)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["students", index, "maxScore"],
          message: "Nilai maksimal wajib diisi jika nilai diberikan.",
        });
      }

      if (
        student.score !== undefined &&
        student.score !== null &&
        student.maxScore !== undefined &&
        student.maxScore !== null &&
        student.score > student.maxScore
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["students", index, "score"],
          message: "Nilai tidak boleh melebihi nilai maksimal.",
        });
      }
    });
  });

// ==========================================
// TUTOR ATTENDANCE VALIDATION
// ==========================================

const updateTutorAttendanceSchema = z
  .object({
    attendanceStatus: z.enum([
      "present",
      "late",
      "sick",
      "permission",
      "absent",
    ]),

    attendanceNote: z.string().nullable().optional(),

    report: z
      .object({
        subjectId: z.uuid(),
        materialId: z.uuid().nullable().optional(),

        topic: z.string().trim().min(1, "Topik pembelajaran wajib diisi."),

        activityNotes: z.string().nullable().optional(),
        strengths: z.string().nullable().optional(),
        difficulties: z.string().nullable().optional(),
        followUp: z.string().nullable().optional(),

        score: z.number().finite().min(0).nullable().optional(),
        maxScore: z.number().finite().positive().nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.report?.score !== undefined &&
      data.report.score !== null &&
      (data.report.maxScore === undefined || data.report.maxScore === null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["report", "maxScore"],
        message: "Nilai maksimal wajib diisi jika nilai diberikan.",
      });
    }

    if (
      data.report?.score !== undefined &&
      data.report.score !== null &&
      data.report.maxScore !== undefined &&
      data.report.maxScore !== null &&
      data.report.score > data.report.maxScore
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["report", "score"],
        message: "Nilai tidak boleh melebihi nilai maksimal.",
      });
    }
  });

// ==========================================
// TUTOR SELF SERVICE
// ==========================================

// GET PROFIL TUTOR
router.get("/me", authenticate, requireRole("tutor"), getMyTutorProfile);

// GET SISWA SAYA
router.get(
  "/me/students",
  authenticate,
  requireRole("tutor"),
  getMyTutorStudentsController,
);

// GET DETAIL SISWA
router.get(
  "/me/students/:id",
  authenticate,
  requireRole("tutor"),
  getMyTutorStudentDetailController,
);

// ==========================================
// TUTOR: KEHADIRAN & LAPORAN BELAJAR
// ==========================================

// GET DAFTAR MATA PELAJARAN AKTIF
router.get(
  "/me/learning/subjects",
  authenticate,
  requireRole("tutor"),
  getMyTutorLearningSubjectsController,
);

// CREATE KEHADIRAN + LAPORAN BELAJAR
router.post(
  "/me/learning/sessions",
  authenticate,
  requireRole("tutor"),
  verifyOrigin,
  verifyCsrfToken,
  validate(tutorLearningSessionSchema),
  createMyTutorLearningSessionController,
);

// ==========================================
// TUTOR DAILY ATTENDANCE
// ==========================================

// GET KEHADIRAN HARIAN
router.get(
  "/me/attendance/daily",
  authenticate,
  requireRole("tutor"),
  getMyTutorDailyAttendanceController,
);

// UPDATE KEHADIRAN
router.patch(
  "/me/attendance/:attendanceId",
  authenticate,
  requireRole("tutor"),
  verifyOrigin,
  verifyCsrfToken,
  validateParams(
    z.object({
      attendanceId: z.uuid("ID kehadiran tidak valid."),
    }),
  ),
  validate(updateTutorAttendanceSchema),
  updateMyTutorAttendanceController,
);

// ==========================================
// ADMIN AUTHORIZATION
// ==========================================

router.use(authenticate, requireRole("super_admin"));

// ==========================================
// GET: DAFTAR TUTOR
// ==========================================

router.get("/", listTutors);

// ==========================================
// GET: DETAIL TUTOR
// ==========================================

router.get(
  "/:id",
  validateParams(
    z.object({
      id: z.uuid("ID tutor tidak valid."),
    }),
  ),
  detailTutor,
);

// ==========================================
// POST: TAMBAH TUTOR + AKUN LOGIN
// ==========================================

router.post(
  "/",
  verifyOrigin,
  verifyCsrfToken,
  validate(createTutorSchema),
  storeTutor,
);

// ==========================================
// PUT: UPDATE TUTOR
// ==========================================

router.put(
  "/:id",
  verifyOrigin,
  verifyCsrfToken,
  validateParams(
    z.object({
      id: z.uuid("ID tutor tidak valid."),
    }),
  ),
  validate(updateTutorSchema),
  updateTutorController,
);

// ==========================================
// PATCH: AKTIFKAN / NONAKTIFKAN TUTOR
// ==========================================

router.patch(
  "/:id/status",
  verifyOrigin,
  verifyCsrfToken,
  validateParams(
    z.object({
      id: z.uuid("ID tutor tidak valid."),
    }),
  ),
  validate(
    z.object({
      isActive: z.boolean({
        error: "Status akun harus berupa boolean.",
      }),
    }),
  ),
  updateTutorStatusController,
);

export default router;
