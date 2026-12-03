// ==========================================
// PLATFORM ADMIN AUTHORIZATION
// ==========================================

export function requirePlatformAdmin(req, res, next) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHENTICATED",
        message: "Silakan login terlebih dahulu.",
      });
    }

    if (!req.user.isActive) {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_INACTIVE",
        message: "Akun Anda tidak aktif.",
      });
    }

    const roles = Array.isArray(req.user.roles) ? req.user.roles : [];

    const isPlatformAdmin = roles.some((role) => {
      if (typeof role === "string") {
        return role === "platform_admin";
      }

      return (
        role?.roleCode === "platform_admin" ||
        role?.role_code === "platform_admin" ||
        role?.code === "platform_admin"
      );
    });

    if (!isPlatformAdmin) {
      return res.status(403).json({
        success: false,
        code: "PLATFORM_ADMIN_REQUIRED",
        message: "Anda tidak memiliki akses administrator platform.",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
}
