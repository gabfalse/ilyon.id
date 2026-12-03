import { pool } from "../config/database.js";

// ==========================================
// ORGANIZATION OWNER AUTHORIZATION
// ==========================================

export async function requireOrganizationOwner(req, res, next) {
  try {
    // 1. Pastikan pengguna sudah login
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        code: "UNAUTHENTICATED",
        message: "Silakan login terlebih dahulu.",
      });
    }

    // 2. Pastikan akun aktif
    if (!req.user.isActive) {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_INACTIVE",
        message: "Akun Anda tidak aktif.",
      });
    }

    // 3. Ambil pilihan organisasi jika dikirim frontend
    const organizationId = req.headers["x-organization-id"];

    // Validasi UUID sebelum query database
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

    // 4. Periksa membership owner aktif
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
        AND om.membership_role = 'owner'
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

    // 5. Tidak memiliki akses owner
    if (result.rows.length === 0) {
      return res.status(403).json({
        success: false,
        code: "ORGANIZATION_OWNER_REQUIRED",
        message: "Anda tidak memiliki akses owner organisasi.",
      });
    }

    // 6. Akun memiliki lebih dari satu organisasi
    // tetapi belum menentukan organisasi yang digunakan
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

    // 7. Simpan organisasi terverifikasi ke request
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
