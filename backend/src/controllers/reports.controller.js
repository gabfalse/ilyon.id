import { getStudentAcademicReport } from "../services/student.service.js";

// ==========================================
// GET STUDENT ACADEMIC REPORT
// ==========================================

export async function getStudentRecapReport(req, res, next) {
  try {
    const {
      search = "",
      status,
      primaryBranchId,
      startDate,
      endDate,
      page = "1",
      limit = "10",
    } = req.query;

    // Validasi pagination
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    if (
      !Number.isInteger(parsedPage) ||
      parsedPage < 1 ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Parameter halaman atau jumlah data tidak valid.",
      });
    }

    // Validasi status
    const allowedStatuses = [
      "active",
      "inactive",
      "graduated",
      "transferred",
      "withdrawn",
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status siswa tidak valid.",
      });
    }

    // Validasi format tanggal
    const isValidDate = (value) => {
      if (!value) return true;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
      }

      const date = new Date(`${value}T00:00:00.000Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    };

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return res.status(400).json({
        success: false,
        message: "Format tanggal tidak valid. Gunakan YYYY-MM-DD.",
      });
    }

    if (startDate && endDate && startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: "Tanggal awal tidak boleh melebihi tanggal akhir.",
      });
    }

    const result = await getStudentAcademicReport({
      search: String(search).trim(),
      status,
      primaryBranchId,
      startDate,
      endDate,
      page: parsedPage,
      limit: parsedLimit,
    });

    return res.status(200).json({
      success: true,
      message: "Laporan rekap data siswa berhasil dimuat.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
