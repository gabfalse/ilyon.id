import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getMyParentStudentProfile,
  submitStudentProfileChangeRequest,
} from "../../Services/EditStudentService";

const INITIAL_FORM = {
  fullName: "",
  nickname: "",
  gender: "",
  birthDate: "",
  schoolName: "",
  schoolGrade: "",
  schoolDismissalTime: "",
  address: "",
  city: "",
  province: "",
  studentPhone: "",
  parentPhone: "",
};

function getInputValue(value) {
  return value === null || value === undefined ? "" : String(value);
}

function normalizeDate(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  return "";
}

function normalizeTime(value) {
  if (!value) return "";

  return String(value).slice(0, 5);
}

function normalizeProfile(profile) {
  return {
    fullName: getInputValue(profile.fullName),
    nickname: getInputValue(profile.nickname),
    gender: getInputValue(profile.gender),
    birthDate: normalizeDate(profile.birthDate),
    schoolName: getInputValue(profile.schoolName),
    schoolGrade: getInputValue(profile.schoolGrade),
    schoolDismissalTime: normalizeTime(profile.schoolDismissalTime),
    address: getInputValue(profile.address),
    city: getInputValue(profile.city),
    province: getInputValue(profile.province),
    studentPhone: getInputValue(profile.studentPhone),
    parentPhone: getInputValue(profile.parentPhone),
  };
}

function TextField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  maxLength,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-[#35485E]"
      >
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#35485E] outline-none transition placeholder:text-gray-400 focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20"
      />
    </div>
  );
}

function SelectField({ label, name, value, onChange, options }) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-[#35485E]"
      >
        {label}
      </label>

      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#35485E] outline-none transition focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TextAreaField({
  label,
  name,
  value,
  onChange,
  placeholder,
  maxLength,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-[#35485E]"
      >
        {label}
      </label>

      <textarea
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={3}
        className="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#35485E] outline-none transition placeholder:text-gray-400 focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20"
      />
    </div>
  );
}

export default function EditStudent() {
  const navigate = useNavigate();
  const { studentId } = useParams();

  const [form, setForm] = useState(INITIAL_FORM);
  const [student, setStudent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD STUDENT PROFILE
  // ==========================================

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const response = await getMyParentStudentProfile(studentId);

        const profile = response?.data ?? response;

        if (!profile || !profile.id) {
          throw new Error("Data profil anak tidak ditemukan.");
        }

        if (!active) return;

        setStudent(profile);
        setForm(normalizeProfile(profile));
      } catch (err) {
        if (!active) return;

        setError(err.message || "Gagal mengambil data profil anak.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (studentId) {
      loadProfile();
    } else {
      setError("ID siswa tidak valid.");
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [studentId]);

  // ==========================================
  // FORM HANDLER
  // ==========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // ==========================================
  // SUBMIT CHANGE REQUEST
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.fullName.trim()) {
      setError("Nama lengkap siswa wajib diisi.");
      return;
    }

    if (form.fullName.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }

    const payload = {};

    for (const [key, value] of Object.entries(form)) {
      const originalValue = student?.[key];

      const normalizedOriginal =
        key === "birthDate"
          ? normalizeDate(originalValue)
          : key === "schoolDismissalTime"
            ? normalizeTime(originalValue)
            : getInputValue(originalValue);

      const normalizedValue = value.trim();

      if (normalizedValue !== normalizedOriginal.trim()) {
        payload[key] = normalizedValue === "" ? null : normalizedValue;
      }
    }

    if (Object.keys(payload).length === 0) {
      setError("Belum ada perubahan data yang diajukan.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await submitStudentProfileChangeRequest(
        studentId,
        payload,
      );

      setSuccess(
        response?.message ||
          response?.data?.message ||
          "Pengajuan perubahan profil berhasil dikirim.",
      );
    } catch (err) {
      setError(err.message || "Gagal mengirim pengajuan perubahan profil.");
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#EAF6F4] border-t-[#70B8AE]" />

        <p className="mt-4 text-sm font-medium text-gray-500">
          Memuat profil anak...
        </p>
      </div>
    );
  }

  // ==========================================
  // ERROR WITHOUT PROFILE
  // ==========================================

  if (!student) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-500">
          !
        </div>

        <h2 className="mt-4 text-lg font-bold text-[#35485E]">
          Profil Anak Tidak Tersedia
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {error || "Data anak tidak dapat ditemukan."}
        </p>

        <button
          type="button"
          onClick={() => navigate("/user/data-anak")}
          className="mt-6 rounded-xl bg-[#70B8AE] px-5 py-3 text-sm font-bold text-white hover:bg-[#5CA69B]"
        >
          Kembali ke Data Anak
        </button>
      </div>
    );
  }

  // ==========================================
  // MAIN CONTENT
  // ==========================================

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* HEADER */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/user/data-anak")}
          className="mb-4 text-sm font-semibold text-[#529F93] hover:underline"
        >
          ← Kembali ke Data Anak
        </button>

        <div>
          <h1 className="text-2xl font-extrabold text-[#35485E]">
            Edit Data Anak
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Periksa dan ajukan perubahan informasi profil anak. Setiap perubahan
            akan diperiksa oleh pihak administrasi sebelum diterapkan.
          </p>
        </div>
      </div>

      {/* STUDENT IDENTITY */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Profil Siswa
            </p>

            <h2 className="mt-2 text-xl font-extrabold text-[#35485E]">
              {student.fullName}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {student.studentCode || "-"}
            </p>
          </div>

          <span className="rounded-full bg-[#EAF6F4] px-4 py-2 text-xs font-bold text-[#4D9D92]">
            {student.branchName || "Unit tidak tersedia"}
          </span>
        </div>
      </section>

      {/* INFORMATION */}
      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <div className="flex gap-3">
          <span className="text-lg">ℹ</span>

          <div>
            <p className="text-sm font-bold text-blue-800">
              Informasi perubahan data
            </p>

            <p className="mt-1 text-sm leading-relaxed text-blue-700">
              Data yang Anda ajukan tidak langsung mengubah profil siswa. Admin
              akan memeriksa pengajuan terlebih dahulu. Data lama tetap
              digunakan sampai perubahan disetujui.
            </p>
          </div>
        </div>
      </div>

      {/* SUCCESS */}
      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-5">
          <p className="font-bold text-green-800">Pengajuan Berhasil Dikirim</p>

          <p className="mt-2 text-sm leading-relaxed text-green-700">
            {success}
          </p>

          <button
            type="button"
            onClick={() => navigate("/user/data-anak")}
            className="mt-4 rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700"
          >
            Kembali ke Data Anak
          </button>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6"
        hidden={Boolean(success)}
      >
        {/* IDENTITAS */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">Identitas Anak</h2>

            <p className="mt-1 text-sm text-gray-500">
              Informasi dasar mengenai siswa.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Nama Lengkap"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Masukkan nama lengkap"
              required
              maxLength={180}
            />

            <TextField
              label="Nama Panggilan"
              name="nickname"
              value={form.nickname}
              onChange={handleChange}
              placeholder="Masukkan nama panggilan"
              maxLength={100}
            />

            <SelectField
              label="Jenis Kelamin"
              name="gender"
              value={form.gender}
              onChange={handleChange}
              options={[
                { value: "", label: "Pilih jenis kelamin" },
                { value: "male", label: "Laki-laki" },
                { value: "female", label: "Perempuan" },
                { value: "other", label: "Lainnya" },
                { value: "unspecified", label: "Tidak disebutkan" },
              ]}
            />

            <TextField
              label="Tanggal Lahir"
              name="birthDate"
              type="date"
              value={form.birthDate}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* PENDIDIKAN */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Informasi Pendidikan
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Informasi sekolah dan jadwal kepulangan anak.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Nama Sekolah"
              name="schoolName"
              value={form.schoolName}
              onChange={handleChange}
              placeholder="Masukkan nama sekolah"
              maxLength={180}
            />

            <TextField
              label="Kelas"
              name="schoolGrade"
              value={form.schoolGrade}
              onChange={handleChange}
              placeholder="Contoh: Kelas 3 SD"
              maxLength={80}
            />

            <TextField
              label="Jam Pulang Sekolah"
              name="schoolDismissalTime"
              type="time"
              value={form.schoolDismissalTime}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* ALAMAT */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Alamat Tempat Tinggal
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Informasi domisili siswa.
            </p>
          </div>

          <div className="space-y-5">
            <TextAreaField
              label="Alamat Lengkap"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Masukkan alamat lengkap"
              maxLength={2000}
            />

            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Kota / Kabupaten"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="Masukkan kota atau kabupaten"
                maxLength={100}
              />

              <TextField
                label="Provinsi"
                name="province"
                value={form.province}
                onChange={handleChange}
                placeholder="Masukkan provinsi"
                maxLength={100}
              />
            </div>
          </div>
        </section>

        {/* KONTAK */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Informasi Kontak
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Nomor kontak yang dapat dihubungi.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Nomor Telepon Anak"
              name="studentPhone"
              type="tel"
              value={form.studentPhone}
              onChange={handleChange}
              placeholder="Masukkan nomor telepon"
              maxLength={40}
            />

            <TextField
              label="Nomor Telepon Orang Tua"
              name="parentPhone"
              type="tel"
              value={form.parentPhone}
              onChange={handleChange}
              placeholder="Masukkan nomor WhatsApp orang tua"
              maxLength={40}
            />
          </div>
        </section>

        {/* ACTION */}
        {!success && (
          <div className="flex flex-col-reverse justify-end gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row">
            <button
              type="button"
              onClick={() => navigate("/user/data-anak")}
              disabled={submitting}
              className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#70B8AE] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#5CA69B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Mengirim Pengajuan..."
                : "Kirim Pengajuan Perubahan"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
