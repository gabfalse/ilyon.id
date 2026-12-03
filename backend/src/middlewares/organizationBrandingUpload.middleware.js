import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

// ==========================================
// UPLOAD CONFIGURATION
// ==========================================

const FILE_CONFIG = {
  logo: {
    maxSize: 2 * 1024 * 1024,
    mimeTypes: new Set(["image/jpeg", "image/png", "image/webp"]),
    extensions: new Set(["jpg", "png", "webp"]),
    message: "Logo harus berupa JPG, PNG, atau WebP.",
  },

  favicon: {
    maxSize: 1 * 1024 * 1024,
    mimeTypes: new Set([
      "image/png",
      "image/webp",
      "image/x-icon",
      "image/vnd.microsoft.icon",
    ]),
    extensions: new Set(["png", "webp", "ico"]),
    message: "Favicon harus berupa PNG, WebP, atau ICO.",
  },
};

// ==========================================
// MULTER
// ==========================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },

  fileFilter(req, file, callback) {
    const field = file.fieldname;
    const config = FILE_CONFIG[field];

    if (!config) {
      const error = new Error("Field upload branding tidak valid.");
      error.statusCode = 400;
      return callback(error);
    }

    const originalName =
      typeof file.originalname === "string"
        ? file.originalname.trim().toLowerCase()
        : "";

    const extension = originalName.split(".").pop();

    if (!config.extensions.has(extension)) {
      const error = new Error(config.message);
      error.statusCode = 400;
      return callback(error);
    }

    if (!config.mimeTypes.has(file.mimetype)) {
      const error = new Error("Tipe file branding tidak diizinkan.");
      error.statusCode = 400;
      return callback(error);
    }

    callback(null, true);
  },
});

// ==========================================
// UPLOAD MIDDLEWARE
// ==========================================

export function uploadOrganizationBranding(req, res, next) {
  upload.single(req.params.type === "favicon" ? "favicon" : "logo")(
    req,
    res,
    (error) => {
      if (!error) return next();

      if (error instanceof multer.MulterError) {
        const isTooLarge = error.code === "LIMIT_FILE_SIZE";

        return res.status(isTooLarge ? 413 : 400).json({
          success: false,
          message: isTooLarge
            ? "Ukuran file branding melebihi batas."
            : "Upload file branding tidak valid.",
        });
      }

      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message || "Upload branding gagal.",
      });
    },
  );
}

// ==========================================
// FILE SIGNATURE VALIDATION
// ==========================================

export async function validateOrganizationBrandingFile(req, res, next) {
  try {
    const type = req.params.type;
    const config = FILE_CONFIG[type];

    if (!config) {
      return res.status(400).json({
        success: false,
        message: "Jenis branding tidak valid.",
      });
    }

    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: "File branding wajib diunggah.",
      });
    }

    if (req.file.size > config.maxSize) {
      return res.status(413).json({
        success: false,
        message: `Ukuran ${type} melebihi batas.`,
      });
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (
      !detectedType ||
      !config.mimeTypes.has(detectedType.mime) ||
      !config.extensions.has(detectedType.ext)
    ) {
      return res.status(400).json({
        success: false,
        message: "Isi file tidak sesuai dengan format yang diizinkan.",
      });
    }

    req.file.detectedMimeType = detectedType.mime;
    req.file.detectedExtension = detectedType.ext;

    return next();
  } catch (error) {
    return next(error);
  }
}
