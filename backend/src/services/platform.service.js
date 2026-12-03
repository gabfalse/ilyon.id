import { pool } from "../config/database.js";

// ==========================================
// PLATFORM DASHBOARD STATISTICS
// ==========================================

export async function getPlatformDashboardStats() {
  const query = `
    SELECT
      (SELECT COUNT(*)::int
       FROM organizations) AS total_organizations,

      (SELECT COUNT(*)::int
       FROM organizations
       WHERE is_active = TRUE) AS active_organizations,

      (SELECT COUNT(*)::int
       FROM users) AS total_users,

      (SELECT COUNT(*)::int
       FROM users
       WHERE is_active = TRUE) AS active_users,

      (SELECT COUNT(*)::int
       FROM organization_members
       WHERE is_active = TRUE) AS active_memberships
  `;

  const result = await pool.query(query);

  return result.rows[0];
}
