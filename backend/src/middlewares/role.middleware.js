export function requireRole(...allowedRoles) {
  return function (req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Silakan login terlebih dahulu.",
        });
      }

      if (!req.user.isActive) {
        return res.status(403).json({
          success: false,
          message: "Akun tidak aktif.",
        });
      }

      const userRoles = Array.isArray(req.user.roles)
        ? req.user.roles
            .map((role) =>
              typeof role === "string"
                ? role
                : role?.roleCode || role?.role_code || role?.code,
            )
            .filter(Boolean)
        : [];

      const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "Anda tidak memiliki izin untuk mengakses fitur ini.",
        });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
