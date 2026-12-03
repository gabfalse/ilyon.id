import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppError } from "./utils/appError.js";
import { pool } from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import userManagementRoutes from "./routes/userManagement.routes.js";
import branchRoutes from "./routes/branch.routes.js";

import studentRoutes from "./routes/student.routes.js";
import parentRoutes from "./routes/parent.routes.js";
import editStudentRoutes from "./routes/editStudent.routes.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import enrollmentContractRoutes from "./routes/enrollmentContract.routes.js";

import tutorRoutes from "./routes/tutor.routes.js";
import staffRoutes from "./routes/staff.routes.js";

import hrDocumentRoutes from "./routes/hrDocument.routes.js";
import recruitmentPublicRoutes from "./routes/recruitmentPublic.routes.js";
import recruitmentRoutes from "./routes/recruitment.routes.js";

import subjectRoutes from "./routes/subject.routes.js";
import programRoutes from "./routes/program.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import financeRoutes from "./routes/finance.routes.js";

import dashboardPublicRoutes from "./routes/dashboardPublic.routes.js";
import sopRoutes from "./routes/sop.routes.js";

import organizationRoutes from "./routes/organization.routes.js";
import platformRoutes from "./routes/platform.routes.js";
// ==========================================
// 1. VALIDASI ENVIRONMENT
// ==========================================

const requiredEnv = ["FRONTEND_URL", "CSRF_SECRET", "DATABASE_URL"];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Environment variable ${key} belum diatur`);
  }
}

if (process.env.CSRF_SECRET.length < 32) {
  throw new Error("CSRF_SECRET minimal 32 karakter");
}

// ==========================================
// 2. INISIALISASI EXPRESS
// ==========================================

const app = express();

app.disable("x-powered-by");

// ==========================================
// 3. HTTP SECURITY
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// ==========================================
// 4. KONFIGURASI CORS
// ==========================================

const allowedOrigins = [
  process.env.FRONTEND_URL,

  ...(process.env.NODE_ENV !== "production" ? ["http://localhost:5173"] : []),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Mengizinkan request tanpa Origin.
      // Proteksi Origin tetap diterapkan pada
      // endpoint autentikasi melalui middleware CSRF.

      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin tidak diizinkan oleh CORS");

      error.status = 403;

      return callback(error);
    },

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-CSRF-Token",
      "X-Active-Branch-Id",
      "X-Organization-Id",
    ],

    optionsSuccessStatus: 204,
  }),
);

// ==========================================
// 5. GLOBAL MIDDLEWARE
// ==========================================

app.use(
  express.json({
    limit: "1mb",
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

// Harus dipasang sebelum authRoutes
// karena autentikasi membaca req.cookies.

app.use(cookieParser());

// ==========================================
// 6. ROOT ENDPOINT
// ==========================================

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    application: "Ilyon Academy",
    message: "Selamat datang di Ilyon Academy API",
    version: "1.0.0",

    endpoints: {
      health: "/api/health",
      database: "/api/health/database",
      // userManagement: "/api/user-management",

      auth: {
        csrf: "/api/auth/csrf",
        register: "/api/auth/register",
        login: "/api/auth/login",
        logout: "/api/auth/logout",
        me: "/api/auth/me",
      },
    },

    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// 7. API HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Ilyon Academy API berjalan!",
    status: "healthy",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// 8. DATABASE HEALTH CHECK
// ==========================================

app.get("/api/health/database", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS server_time");

    return res.status(200).json({
      success: true,
      message: "Database berhasil terhubung!",
      database: "connected",
      serverTime: result.rows[0].server_time,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed:", error.message);

    return res.status(503).json({
      success: false,
      message: "Koneksi ke database gagal",
      database: "disconnected",
    });
  }
});

// ==========================================
// 9. API ROUTES
// ==========================================
// Auth
app.use("/api/auth", authRoutes);
app.use("/api/user-management", userManagementRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/organization", organizationRoutes);
app.use("/api/platform", platformRoutes);

// ==========================================
// Student Related
// ==========================================

app.use("/api/students", studentRoutes);

// Reports
app.use("/api/reports", reportsRoutes);

// Harus sebelum parentRoutes
app.use("/api/parents", editStudentRoutes);

app.use("/api/parents", parentRoutes);

app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/enrollment-contracts", enrollmentContractRoutes);

// Staff related
app.use("/api/tutors", tutorRoutes);
app.use("/api/staff", staffRoutes);

// recruitment related
app.use("/api/hr-documents", hrDocumentRoutes);
app.use("/api/recruitment/public", recruitmentPublicRoutes);
app.use("/api/recruitment", recruitmentRoutes);

// progam related
app.use("/api/subjects", subjectRoutes);
app.use("/api/programs", programRoutes);

// Finance Management
app.use("/api/finance", financeRoutes);

// user related
app.use("/api/public", dashboardPublicRoutes);

// SOP Management & Reader
app.use("/api/sops", sopRoutes);

// ==========================================
// 10. ROUTE NOT FOUND
// ==========================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    code: "ENDPOINT_NOT_FOUND",
    message: "Endpoint tidak ditemukan.",
  });
});

// ==========================================
// 11. GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isProduction = process.env.NODE_ENV === "production";

  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "Terjadi kesalahan pada server. Silakan coba kembali nanti.";

  // ------------------------------------------
  // 1. APP ERROR
  // ------------------------------------------

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.publicMessage;
  }

  // ------------------------------------------
  // 2. ZOD VALIDATION ERROR
  // ------------------------------------------
  else if (
    err.name === "ZodError" ||
    (Array.isArray(err.issues) && err.name !== "SyntaxError")
  ) {
    statusCode = 400;
    code = "VALIDATION_ERROR";

    message = err.issues?.[0]?.message || "Data yang dikirim tidak valid.";
  }

  // ------------------------------------------
  // 3. POSTGRESQL ERROR
  // ------------------------------------------
  else if (typeof err.code === "string" && /^[0-9A-Z]{5}$/.test(err.code)) {
    switch (err.code) {
      // Duplicate unique value
      case "23505": {
        statusCode = 409;
        code = "DUPLICATE_DATA";

        const constraint = String(err.constraint || "").toLowerCase();

        if (/email/.test(constraint)) {
          code = "EMAIL_ALREADY_EXISTS";
          message = "Email sudah digunakan.";
        } else if (
          /phone|telephone|mobile|nomor_telepon|no_telepon/.test(constraint)
        ) {
          code = "PHONE_ALREADY_EXISTS";
          message = "Nomor telepon sudah digunakan.";
        } else {
          message = "Data sudah terdaftar dan tidak boleh duplikat.";
        }

        break;
      }

      // Foreign key violation
      case "23503":
        statusCode = 409;
        code = "RELATED_DATA_CONFLICT";
        message = "Data terkait tidak ditemukan atau masih digunakan.";
        break;

      // Not null violation
      case "23502":
        statusCode = 400;
        code = "REQUIRED_FIELD_MISSING";
        message = "Ada data wajib yang belum diisi.";
        break;

      // Check constraint violation
      case "23514":
        statusCode = 400;
        code = "DATA_CONSTRAINT_VIOLATION";
        message = "Data tidak memenuhi ketentuan yang berlaku.";
        break;

      // Invalid text representation
      case "22P02":
        statusCode = 400;
        code = "INVALID_DATA_FORMAT";
        message = "Format data yang dikirim tidak valid.";
        break;

      // Deadlock
      case "40P01":
        statusCode = 409;
        code = "DATABASE_CONFLICT";
        message = "Data sedang diproses. Silakan coba kembali.";
        break;

      // Serialization failure
      case "40001":
        statusCode = 409;
        code = "TRANSACTION_CONFLICT";
        message = "Terjadi konflik pemrosesan data. Silakan coba kembali.";
        break;

      default:
        statusCode = 500;
        code = "DATABASE_ERROR";
        message = "Terjadi kesalahan saat memproses data.";
    }
  }

  // ------------------------------------------
  // 4. EXPRESS / HTTP ERROR
  // ------------------------------------------
  else if (
    Number.isInteger(Number(err.statusCode || err.status)) &&
    Number(err.statusCode || err.status) >= 400 &&
    Number(err.statusCode || err.status) <= 599
  ) {
    statusCode = Number(err.statusCode || err.status);

    const httpErrors = {
      400: {
        code: "BAD_REQUEST",
        message: "Data atau permintaan tidak valid.",
      },
      401: {
        code: "UNAUTHORIZED",
        message: "Autentikasi diperlukan.",
      },
      403: {
        code: "FORBIDDEN",
        message: "Anda tidak memiliki izin untuk melakukan tindakan ini.",
      },
      404: {
        code: "NOT_FOUND",
        message: "Data atau endpoint tidak ditemukan.",
      },
      409: {
        code: "CONFLICT",
        message: "Permintaan mengalami konflik dengan data yang ada.",
      },
      413: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Ukuran data yang dikirim terlalu besar.",
      },
      415: {
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Format data yang dikirim tidak didukung.",
      },
      422: {
        code: "UNPROCESSABLE_ENTITY",
        message: "Data tidak dapat diproses.",
      },
      429: {
        code: "TOO_MANY_REQUESTS",
        message: "Terlalu banyak percobaan. Silakan coba kembali nanti.",
      },
      503: {
        code: "SERVICE_UNAVAILABLE",
        message: "Layanan sementara tidak tersedia.",
      },
    };

    const httpError = httpErrors[statusCode];

    if (httpError) {
      code = httpError.code;
      message = httpError.message;
    }
  }

  // ------------------------------------------
  // 5. BODY PARSER ERROR
  // ------------------------------------------

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Format JSON yang dikirim tidak valid.";
  }

  if (err.type === "entity.too.large") {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Ukuran data yang dikirim terlalu besar.";
  }

  // ------------------------------------------
  // 6. FINAL STATUS VALIDATION
  // ------------------------------------------

  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
    code = "INTERNAL_SERVER_ERROR";
    message = "Terjadi kesalahan pada server.";
  }

  // ------------------------------------------
  // 7. SERVER LOG
  // ------------------------------------------

  console.error("API Error:", {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    code,
    message: err.message,
    ...(err.constraint ? { constraint: err.constraint } : {}),
    ...(isProduction ? {} : { stack: err.stack }),
  });

  // ------------------------------------------
  // 8. CLIENT RESPONSE
  // ------------------------------------------

  return res.status(statusCode).json({
    success: false,
    code,
    message,
  });
});

// ==========================================
// 12. EXPORT APP
// ==========================================

export default app;
