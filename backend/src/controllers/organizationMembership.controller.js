import { getUserOrganizations } from "../services/organizationMembership.service.js";

// ==========================================
// GET MY ORGANIZATIONS
// ==========================================

export async function getMyOrganizations(req, res, next) {
  try {
    const organizations = await getUserOrganizations(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Daftar organisasi berhasil diambil.",
      data: {
        organizations,
      },
    });
  } catch (error) {
    return next(error);
  }
}
