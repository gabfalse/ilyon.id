import { useOrganization } from "../Contexts/OrganizationContext";

export default function OrganizationSwitcher() {
  const {
    organizations,
    activeOrganization,
    activeOrganizationId,
    selectOrganization,
    loading,
  } = useOrganization();

  if (loading || organizations.length === 0) {
    return null;
  }

  if (organizations.length === 1) {
    return (
      <div className="hidden rounded-xl border border-[#DCECE9] bg-[#F1F8F7] px-3 py-2 sm:block">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#529F93]">
          Organisasi
        </p>
        <p className="max-w-[180px] truncate text-sm font-bold text-[#35485E]">
          {activeOrganization?.organization?.name ||
            organizations[0].organization?.name}
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <label
        htmlFor="organization-switcher"
        className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-gray-400"
      >
        Organisasi Aktif
      </label>

      <select
        id="organization-switcher"
        value={activeOrganizationId || ""}
        onChange={(event) => {
          if (event.target.value) {
            selectOrganization(event.target.value);
          }
        }}
        className="max-w-[190px] rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-[#35485E] outline-none focus:border-[#529F93]"
      >
        <option value="" disabled>
          Pilih organisasi
        </option>

        {organizations.map((organization) => (
          <option
            key={organization.organizationId}
            value={organization.organizationId}
          >
            {organization.organization?.name}
          </option>
        ))}
      </select>
    </div>
  );
}
