import { AUTH_CONFIG } from "../config/auth.js";
import { getSessionByToken } from "../services/session.service.js";

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_CONFIG.cookieName];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Silakan login terlebih dahulu.",
      });
    }

    const session = await getSessionByToken(token);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session tidak valid atau sudah kedaluwarsa.",
      });
    }

    req.user = {
      id: session.user_id,
      email: session.email,
      phone: session.phone,
      fullName: session.full_name,
      sessionId: session.session_id,
      isActive: session.is_active,
      roles: session.roles || [],
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

// ==========================================
// ROLE AUTHORIZATION MIDDLEWARE
// ==========================================

export function requireRole(...allowedRoles) {
  return function (req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Silakan login terlebih dahulu.",
        });
      }

      const userRoles = (req.user.roles || []).map((role) =>
        typeof role === "string" ? role : role.roleCode,
      );

      const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "Anda tidak memiliki akses ke fitur ini.",
        });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
