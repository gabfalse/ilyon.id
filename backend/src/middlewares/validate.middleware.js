const VALIDATION_TARGETS = ["body", "params", "query"];

export function validateRequest(schema, target = "body") {
  if (!schema || typeof schema.safeParse !== "function") {
    throw new TypeError("Schema validasi Zod tidak valid.");
  }

  if (!VALIDATION_TARGETS.includes(target)) {
    throw new TypeError(`Target validasi tidak didukung: ${target}`);
  }

  return function validate(req, res, next) {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Data yang dikirim tidak valid.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Simpan hasil parsing yang sudah tervalidasi.
    // Params dan query tidak perlu ditulis ulang.
    if (target === "body") {
      req.body = result.data;
    } else {
      req.validated = {
        ...req.validated,
        [target]: result.data,
      };
    }

    return next();
  };
}
