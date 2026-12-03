import { pool } from "../config/database.js";

export async function requireOrganizationAccess(req, res, next) {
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

    const organizationId = req.headers["x-organization-id"];

    if (
      organizationId &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        organizationId,
      )
    ) {
      return res.status(400).json({
        success: false,
        code: "INVALID_ORGANIZATION_ID",
        message: "ID organisasi tidak valid.",
      });
    }

    const query = `
      SELECT
        om.id AS membership_id,
        om.organization_id,
        om.membership_role,
        o.name AS organization_name,
        o.slug AS organization_slug
      FROM organization_members om
      INNER JOIN organizations o
        ON o.id = om.organization_id
      WHERE om.user_id = $1
        AND LOWER(om.membership_role) IN ('owner', 'admin')
        AND om.is_active = TRUE
        AND o.is_active = TRUE
        AND (
          $2::uuid IS NULL
          OR om.organization_id = $2::uuid
        )
      ORDER BY o.name ASC
    `;

    const result = await pool.query(query, [
      req.user.id,
      organizationId || null,
    ]);

    if (result.rows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ORGANIZATION_ACCESS_REQUIRED",
        message: "Anda tidak memiliki akses ke organisasi ini.",
      });
    }

    if (!organizationId && result.rows.length > 1) {
      return res.status(409).json({
        success: false,
        code: "ORGANIZATION_SELECTION_REQUIRED",
        message: "Silakan tentukan organisasi yang ingin dikelola.",
        data: {
          organizations: result.rows.map((item) => ({
            id: item.organization_id,
            name: item.organization_name,
            slug: item.organization_slug,
          })),
        },
      });
    }

    const membership = result.rows[0];

    req.organization = {
      id: membership.organization_id,
      name: membership.organization_name,
      slug: membership.organization_slug,
      membershipId: membership.membership_id,
      membershipRole: membership.membership_role,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
