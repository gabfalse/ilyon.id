import { requireRole } from "./role.middleware.js";
import { resolveActiveBranch } from "./activeBranch.middleware.js";
import { requireOrganizationAccess } from "./organizationAccess.middleware.js";

export function requireFinanceAccess(req, res, next) {
  const roles = Array.isArray(req.user?.roles) ? req.user.roles : [];

  const roleCodes = roles
    .map((role) =>
      typeof role === "string"
        ? role
        : role?.roleCode || role?.role_code || role?.code,
    )
    .filter(Boolean);

  // super_admin wajib memiliki membership organisasi aktif.
  // Tidak boleh menggunakan akses global lintas organisasi.
  if (roleCodes.includes("super_admin")) {
    return requireOrganizationAccess(req, res, next);
  }

  // Akses khusus organisasi SaaS.
  if (
    roleCodes.includes("organization_admin") ||
    roleCodes.includes("organization_owner")
  ) {
    return requireOrganizationAccess(req, res, next);
  }

  // Jalur akses lama untuk admin cabang.
  if (roleCodes.includes("branch_admin")) {
    return requireRole("branch_admin")(req, res, (error) => {
      if (error) return next(error);

      return resolveActiveBranch(req, res, next);
    });
  }

  // Role lainnya harus memiliki membership organisasi yang memenuhi syarat.
  return requireOrganizationAccess(req, res, next);
}
