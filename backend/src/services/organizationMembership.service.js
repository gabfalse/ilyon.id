import { pool } from "../config/database.js";

// ==========================================
// GET USER ORGANIZATIONS
// ==========================================

export async function getUserOrganizations(userId) {
  const query = `
    SELECT
      om.id AS membership_id,
      om.organization_id,
      om.membership_role,
      om.is_active AS membership_is_active,

      o.name AS organization_name,
      o.slug AS organization_slug,
      o.is_active AS organization_is_active

    FROM organization_members om

    INNER JOIN organizations o
      ON o.id = om.organization_id

    WHERE
      om.user_id = $1
      AND om.is_active = TRUE
      AND o.is_active = TRUE

    ORDER BY
      CASE
        WHEN om.membership_role = 'owner' THEN 0
        ELSE 1
      END,
      o.name ASC
  `;

  const { rows } = await pool.query(query, [userId]);

  return rows.map((row) => ({
    membershipId: row.membership_id,
    organizationId: row.organization_id,
    membershipRole: row.membership_role,
    organization: {
      id: row.organization_id,
      name: row.organization_name,
      slug: row.organization_slug,
      isActive: row.organization_is_active,
    },
  }));
}
