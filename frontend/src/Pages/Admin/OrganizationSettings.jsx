import { useCallback, useEffect, useRef, useState } from "react";
import {
  getOrganizationProfile,
  updateOrganizationProfile,
  uploadOrganizationBranding,
} from "../../Services/OrganizationService";

const INITIAL_FORM = {
  profile: {
    name: "",
    legalName: "",
    foundedYear: "",
    email: "",
    phone: "",
    whatsapp: "",
    websiteUrl: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    timezone: "Asia/Jakarta",
    currency: "IDR",
    logoUrl: "",
  },
  branding: {
    shortName: "",
    tagline: "",
    description: "",
    primaryColor: "#529F93",
    secondaryColor: "#35485E",
    accentColor: "#F2BD4B",
    backgroundColor: "#FCFAF5",
    surfaceColor: "#FFFFFF",
    textColor: "#35485E",
    fontFamily: "Nunito Sans",
    theme: "light",
    faviconUrl: "",
  },
};

const COLOR_FIELDS = [
  ["primaryColor", "Warna utama"],
  ["secondaryColor", "Warna sekunder"],
  ["accentColor", "Warna aksen"],
  ["backgroundColor", "Warna background"],
  ["surfaceColor", "Warna surface"],
  ["textColor", "Warna teks"],
];

function getProfileData(response) {
  return response?.data ?? response;
}

export default function OrganizationSettings() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Satu file untuk logo dan favicon.
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [brandingFile, setBrandingFile] = useState(null);

  const brandingInputRef = useRef(null);

  // ==========================================
  // LOAD ORGANIZATION PROFILE
  // ==========================================

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getOrganizationProfile();
      const data = getProfileData(response);

      setForm({
        profile: {
          ...INITIAL_FORM.profile,
          ...data.profile,
          name: data.organization?.name || "",
          foundedYear: data.profile?.foundedYear || "",
          logoUrl: data.profile?.logoUrl || "",
        },
        branding: {
          ...INITIAL_FORM.branding,
          ...data.branding,
          faviconUrl: data.branding?.faviconUrl || "",
        },
      });
    } catch (err) {
      setError(err.message || "Gagal memuat profil organisasi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // ==========================================
  // PROFILE FORM HANDLERS
  // ==========================================

  const handleProfileChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      profile: {
        ...current.profile,
        [name]: value,
      },
    }));
  };

  const handleBrandingChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      branding: {
        ...current.branding,
        [name]: value,
      },
    }));
  };

  // ==========================================
  // BRANDING FILE HANDLER
  // ==========================================

  const handleBrandingFileChange = (file) => {
    if (!file) return;

    const allowedTypes = ["image/png", "image/webp"];
    const allowedExtensions = ["png", "webp"];
    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Foto harus berupa PNG atau WebP.");
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      setError("Tipe foto tidak sesuai. Gunakan PNG atau WebP.");
      return;
    }

    if (file.size > 1024 * 1024) {
      setError("Ukuran foto maksimal 1 MB.");
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImagePreview(URL.createObjectURL(file));
    setBrandingFile(file);

    setError("");
    setSuccess("");
  };

  // ==========================================
  // UPLOAD LOGO & FAVICON
  // ==========================================

  const handleBrandingUpload = async () => {
    if (!brandingFile) {
      setError("Pilih foto terlebih dahulu.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      // Upload foto sebagai logo.
      await uploadOrganizationBranding("logo", brandingFile);

      // Upload foto yang sama sebagai favicon.
      await uploadOrganizationBranding("favicon", brandingFile);

      setSuccess("Logo dan favicon berhasil diperbarui.");

      setBrandingFile(null);

      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
        setImagePreview(null);
      }

      await loadProfile();
    } catch (err) {
      setError(
        err.message ||
          "Upload logo dan favicon gagal. Periksa kembali hasil upload.",
      );
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // SAVE ORGANIZATION PROFILE
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const foundedYear =
        form.profile.foundedYear === ""
          ? null
          : Number(form.profile.foundedYear);

      const payload = {
        profile: {
          legalName: form.profile.legalName,
          foundedYear,
          email: form.profile.email,
          phone: form.profile.phone,
          whatsapp: form.profile.whatsapp,
          websiteUrl: form.profile.websiteUrl,
          address: form.profile.address,
          city: form.profile.city,
          province: form.profile.province,
          postalCode: form.profile.postalCode,
          timezone: form.profile.timezone,
          currency: form.profile.currency,
        },
        organization: {
          name: form.profile.name,
        },
        branding: {
          shortName: form.branding.shortName,
          tagline: form.branding.tagline,
          description: form.branding.description,
          primaryColor: form.branding.primaryColor,
          secondaryColor: form.branding.secondaryColor,
          accentColor: form.branding.accentColor,
          backgroundColor: form.branding.backgroundColor,
          surfaceColor: form.branding.surfaceColor,
          textColor: form.branding.textColor,
          fontFamily: form.branding.fontFamily,
          theme: form.branding.theme,
        },
      };

      const response = await updateOrganizationProfile(payload);

      setSuccess(response?.message || "Profil organisasi berhasil diperbarui.");

      await loadProfile();
    } catch (err) {
      setError(err.message || "Gagal menyimpan profil organisasi.");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // STYLING
  // ==========================================

  const inputClass =
    "mt-1 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#35485E] outline-none transition focus:border-[#70B8AE] focus:ring-2 focus:ring-[#70B8AE]/20";

  const labelClass = "text-sm font-semibold text-[#35485E]";

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#EAF5F3] border-t-[#529F93]" />
          <p className="mt-3 text-sm text-gray-500">
            Memuat pengaturan organisasi...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* HEADER */}
      <div>
        <p className="text-sm font-semibold text-[#529F93]">
          PENGATURAN ORGANISASI
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#35485E]">
          Profil & Branding
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Kelola identitas, informasi kontak, dan tampilan organisasi.
        </p>
      </div>

      {/* ALERT */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* IDENTITAS ORGANISASI */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Identitas Organisasi
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Informasi utama lembaga atau bimbingan belajar.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <label className={labelClass}>
              Nama organisasi *
              <input
                name="name"
                value={form.profile.name}
                onChange={handleProfileChange}
                className={inputClass}
                required
                minLength={3}
                maxLength={150}
              />
            </label>

            <label className={labelClass}>
              Nama legal
              <input
                name="legalName"
                value={form.profile.legalName}
                onChange={handleProfileChange}
                className={inputClass}
                maxLength={200}
              />
            </label>

            <label className={labelClass}>
              Tahun berdiri
              <input
                type="number"
                name="foundedYear"
                value={form.profile.foundedYear}
                onChange={handleProfileChange}
                className={inputClass}
                min="1800"
                max="2200"
                placeholder="Contoh: 2020"
              />
            </label>

            <label className={labelClass}>
              Nama Website
              <input
                name="shortName"
                value={form.branding.shortName || ""}
                onChange={handleBrandingChange}
                className={inputClass}
                maxLength={50}
              />
            </label>

            <label className={`${labelClass} md:col-span-2`}>
              Tagline
              <input
                name="tagline"
                value={form.branding.tagline || ""}
                onChange={handleBrandingChange}
                className={inputClass}
                maxLength={200}
              />
            </label>

            <label className={`${labelClass} md:col-span-2`}>
              Deskripsi organisasi
              <textarea
                name="description"
                value={form.branding.description || ""}
                onChange={handleBrandingChange}
                className={inputClass}
                rows={4}
                maxLength={2000}
              />
            </label>
          </div>
        </section>

        {/* INFORMASI KONTAK */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Informasi Kontak
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Kontak resmi organisasi.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              ["email", "Email", "email"],
              ["phone", "Nomor telepon", "tel"],
              ["whatsapp", "WhatsApp", "tel"],
              ["websiteUrl", "Website", "url"],
            ].map(([name, label, type]) => (
              <label key={name} className={labelClass}>
                {label}
                <input
                  type={type}
                  name={name}
                  value={form.profile[name]}
                  onChange={handleProfileChange}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </section>

        {/* ALAMAT */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="mb-6 text-lg font-bold text-[#35485E]">
            Alamat Organisasi
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label className={`${labelClass} md:col-span-2`}>
              Alamat lengkap
              <textarea
                name="address"
                value={form.profile.address}
                onChange={handleProfileChange}
                className={inputClass}
                rows={3}
              />
            </label>

            {[
              ["city", "Kota / Kabupaten"],
              ["province", "Provinsi"],
              ["postalCode", "Kode pos"],
            ].map(([name, label]) => (
              <label key={name} className={labelClass}>
                {label}
                <input
                  name={name}
                  value={form.profile[name]}
                  onChange={handleProfileChange}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </section>

        {/* BRANDING */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#35485E]">
              Branding & Tampilan
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Atur logo, favicon, warna, font, dan tema aplikasi organisasi.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* LOGO & FAVICON */}
            <div className="rounded-xl border border-gray-200 p-5 md:col-span-2">
              <h3 className="font-semibold text-[#35485E]">
                Logo & Favicon Organisasi
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Gunakan satu foto untuk logo aplikasi dan favicon browser.
                Format PNG atau WebP, maksimal 1 MB.
              </p>

              <div className="mt-4 flex min-h-40 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-[#FCFAF5] p-4">
                {imagePreview ||
                form.profile.logoUrl ||
                form.branding.faviconUrl ? (
                  <img
                    src={
                      imagePreview ||
                      form.profile.logoUrl ||
                      form.branding.faviconUrl
                    }
                    alt="Logo dan favicon organisasi"
                    className="max-h-28 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-sm text-gray-400">
                    Belum ada foto logo
                  </span>
                )}
              </div>

              <input
                ref={brandingInputRef}
                type="file"
                accept=".png,.webp"
                className="hidden"
                onChange={(event) =>
                  handleBrandingFileChange(event.target.files?.[0])
                }
              />

              <button
                type="button"
                onClick={() => brandingInputRef.current?.click()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#529F93] bg-[#EAF5F3] px-4 py-3 text-sm font-bold text-[#438F83] transition hover:bg-[#DDF0EC]"
              >
                <span>📁</span>
                {brandingFile ? "Ganti Foto" : "Pilih Foto"}
              </button>

              {brandingFile && (
                <p className="mt-2 truncate text-xs text-gray-500">
                  File dipilih: {brandingFile.name}
                </p>
              )}

              <button
                type="button"
                onClick={handleBrandingUpload}
                disabled={!brandingFile || uploading}
                className="mt-4 w-full rounded-lg bg-[#529F93] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#438F83] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading
                  ? "Mengunggah Logo & Favicon..."
                  : "Unggah Logo & Favicon"}
              </button>
            </div>
          </div>

          {/* WARNA */}
          <h3 className="mb-4 font-semibold text-[#35485E]">Palet Warna</h3>

          <div className="grid gap-5 sm:grid-cols-2">
            {COLOR_FIELDS.map(([name, label]) => (
              <div key={name}>
                <label className={labelClass}>{label}</label>

                <div className="mt-2 flex items-center gap-3 rounded-xl border border-gray-200 p-3">
                  <input
                    type="color"
                    name={name}
                    value={form.branding[name] || "#FFFFFF"}
                    onChange={handleBrandingChange}
                    className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent"
                  />

                  <input
                    name={name}
                    value={form.branding[name] || ""}
                    onChange={handleBrandingChange}
                    className="min-w-0 flex-1 border-0 bg-transparent text-sm font-semibold uppercase outline-none"
                    maxLength={7}
                  />
                </div>
              </div>
            ))}

            {/* FONT */}
            <label className={labelClass}>
              Font aplikasi
              <select
                name="fontFamily"
                value={form.branding.fontFamily || "Nunito Sans"}
                onChange={handleBrandingChange}
                className={inputClass}
              >
                <option value="Nunito Sans">Nunito Sans</option>
                <option value="Inter">Inter</option>
                <option value="Roboto">Roboto</option>
                <option value="Poppins">Poppins</option>
                <option value="Open Sans">Open Sans</option>
              </select>
            </label>

            {/* THEME */}
            <label className={labelClass}>
              Tema aplikasi
              <select
                name="theme"
                value={form.branding.theme || "light"}
                onChange={handleBrandingChange}
                className={inputClass}
              >
                <option value="light">Terang</option>
                <option value="dark">Gelap</option>
                <option value="system">Mengikuti sistem</option>
              </select>
            </label>
          </div>

          {/* PREVIEW */}
          <div
            className="mt-8 rounded-2xl border p-5"
            style={{
              backgroundColor: form.branding.backgroundColor,
              color: form.branding.textColor,
            }}
          >
            <p className="text-xs font-bold uppercase tracking-wider opacity-60">
              Preview Branding
            </p>

            <div
              className="mt-3 rounded-xl p-4"
              style={{
                backgroundColor: form.branding.surfaceColor,
              }}
            >
              <div className="flex items-center gap-3">
                {(imagePreview ||
                  form.profile.logoUrl ||
                  form.branding.faviconUrl) && (
                  <img
                    src={
                      imagePreview ||
                      form.profile.logoUrl ||
                      form.branding.faviconUrl
                    }
                    alt="Logo preview"
                    className="h-12 w-12 object-contain"
                  />
                )}

                <div>
                  <h3 className="text-xl font-extrabold">
                    {form.branding.shortName ||
                      form.profile.name ||
                      "Nama Organisasi"}
                  </h3>

                  <p className="mt-1 text-sm">{form.branding.tagline}</p>
                </div>
              </div>

              <button
                type="button"
                className="mt-4 rounded-lg px-4 py-2 text-sm font-bold text-white"
                style={{
                  backgroundColor: form.branding.primaryColor,
                }}
              >
                Contoh Tombol
              </button>
            </div>
          </div>
        </section>

        {/* PENGATURAN REGIONAL */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="mb-6 text-lg font-bold text-[#35485E]">
            Pengaturan Regional
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label className={labelClass}>
              Zona waktu
              <input
                name="timezone"
                value={form.profile.timezone}
                onChange={handleProfileChange}
                className={inputClass}
                placeholder="Asia/Jakarta"
              />
            </label>

            <label className={labelClass}>
              Mata uang
              <input
                name="currency"
                value={form.profile.currency}
                onChange={handleProfileChange}
                className={inputClass}
                maxLength={3}
                placeholder="IDR"
              />
            </label>
          </div>
        </section>

        {/* ACTION */}
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={loadProfile}
            disabled={saving || uploading}
            className="rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Muat Ulang
          </button>

          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-xl bg-[#529F93] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#438F83] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
