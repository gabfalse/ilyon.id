import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { useAuth } from "./AuthContext";

import {
  getMyOrganizations,
  getOrganizationProfile,
} from "../Services/OrganizationService";

import { setActiveOrganizationId } from "../Services/Api";

const OrganizationContext = createContext(null);

// ==========================================
// ORGANIZATION PROVIDER
// ==========================================

export function OrganizationProvider({ children }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [organizations, setOrganizations] = useState([]);
  const [activeOrganization, setActiveOrganization] = useState(null);

  const [organizationProfile, setOrganizationProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  // Menyimpan pilihan organisasi terakhir tanpa dependency berulang.
  const activeOrganizationRef = useRef(null);

  // Mencegah response lama menimpa data organisasi terbaru.
  const profileRequestRef = useRef(0);

  // ==========================================
  // SYNC ACTIVE ORGANIZATION REF
  // ==========================================

  useEffect(() => {
    activeOrganizationRef.current = activeOrganization;
  }, [activeOrganization]);

  // ==========================================
  // CLEAR ORGANIZATION
  // ==========================================

  const clearOrganization = useCallback(() => {
    activeOrganizationRef.current = null;
    profileRequestRef.current += 1;

    setOrganizations([]);
    setActiveOrganization(null);
    setOrganizationProfile(null);

    setActiveOrganizationId(null);

    setLoading(false);
    setProfileLoading(false);
  }, []);

  // ==========================================
  // LOAD ORGANIZATIONS
  // ==========================================

  const loadOrganizations = useCallback(async () => {
    if (!isAuthenticated || !user) {
      clearOrganization();
      return [];
    }

    try {
      setLoading(true);

      const result = await getMyOrganizations();
      const organizationList = result.data?.organizations || [];

      setOrganizations(organizationList);

      const currentOrganizationId =
        activeOrganizationRef.current?.organizationId;

      // Pertahankan organisasi yang sebelumnya dipilih.
      const existingSelection = organizationList.find(
        (item) => item.organizationId === currentOrganizationId,
      );

      let selectedOrganization = null;

      if (existingSelection) {
        selectedOrganization = existingSelection;
      } else if (organizationList.length === 1) {
        // Pilih otomatis jika hanya ada satu organisasi.
        selectedOrganization = organizationList[0];
      }

      const selectedOrganizationId =
        selectedOrganization?.organizationId || null;

      const previousOrganizationId =
        activeOrganizationRef.current?.organizationId || null;

      activeOrganizationRef.current = selectedOrganization;

      setActiveOrganization(selectedOrganization);

      setActiveOrganizationId(selectedOrganizationId);

      // Bersihkan branding jika organisasi berubah.
      if (previousOrganizationId !== selectedOrganizationId) {
        profileRequestRef.current += 1;
        setOrganizationProfile(null);
      }

      return organizationList;
    } catch (error) {
      clearOrganization();
      throw error;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, clearOrganization]);

  // ==========================================
  // SELECT ORGANIZATION
  // ==========================================

  const selectOrganization = useCallback(
    (organizationId) => {
      const selected = organizations.find(
        (item) => item.organizationId === organizationId,
      );

      if (!selected) {
        throw new Error("Organisasi tidak tersedia.");
      }

      if (
        activeOrganizationRef.current?.organizationId ===
        selected.organizationId
      ) {
        return selected;
      }

      // Perbarui ref dan header API.
      activeOrganizationRef.current = selected;

      setActiveOrganizationId(selected.organizationId);

      // Perbarui organisasi aktif.
      setActiveOrganization(selected);

      // Batalkan response profil sebelumnya.
      profileRequestRef.current += 1;

      // Bersihkan profil organisasi sebelumnya.
      setOrganizationProfile(null);

      return selected;
    },
    [organizations],
  );

  // ==========================================
  // LOAD ORGANIZATION PROFILE
  // ==========================================

  const loadOrganizationProfile = useCallback(async () => {
    if (!isAuthenticated || !activeOrganizationRef.current?.organizationId) {
      setOrganizationProfile(null);
      return null;
    }

    const requestId = ++profileRequestRef.current;

    try {
      setProfileLoading(true);

      const result = await getOrganizationProfile();
      const profile = result.data || null;

      if (requestId === profileRequestRef.current) {
        setOrganizationProfile(profile);
      }

      return profile;
    } catch (error) {
      if (requestId === profileRequestRef.current) {
        setOrganizationProfile(null);
      }

      throw error;
    } finally {
      if (requestId === profileRequestRef.current) {
        setProfileLoading(false);
      }
    }
  }, [isAuthenticated]);

  // ==========================================
  // REFRESH BRANDING
  // ==========================================

  const refreshBranding = useCallback(async () => {
    return loadOrganizationProfile();
  }, [loadOrganizationProfile]);

  // ==========================================
  // AUTH STATE LISTENER
  // ==========================================

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      clearOrganization();
      return;
    }

    loadOrganizations().catch((error) => {
      console.error("Gagal memuat organisasi:", error);
    });
  }, [authLoading, isAuthenticated, loadOrganizations, clearOrganization]);

  // ==========================================
  // LOAD PROFILE WHEN ACTIVE ORGANIZATION CHANGES
  // ==========================================

  useEffect(() => {
    if (
      authLoading ||
      !isAuthenticated ||
      !activeOrganization?.organizationId
    ) {
      setOrganizationProfile(null);
      return;
    }

    loadOrganizationProfile().catch((error) => {
      console.error("Gagal memuat profil organisasi:", error);
    });
  }, [
    authLoading,
    isAuthenticated,
    activeOrganization?.organizationId,
    loadOrganizationProfile,
  ]);

  // ==========================================
  // ORGANIZATION DATA SHORTCUTS
  // ==========================================

  const organization = organizationProfile?.organization || null;

  const profile = organizationProfile?.profile || null;

  const branding = organizationProfile?.branding || null;

  // ==========================================
  // DYNAMIC DOCUMENT BRANDING
  // ==========================================

  useEffect(() => {
    if (!organizationProfile) return;

    const organizationName = organization?.name || "Aplikasi";

    const shortName = branding?.shortName || organizationName;

    const description =
      branding?.description ||
      branding?.tagline ||
      `Platform ${organizationName}`;

    const faviconUrl = branding?.faviconUrl;

    const primaryColor = branding?.primaryColor;

    // Judul browser.
    document.title = shortName;

    // Helper untuk memperbarui meta tag.
    const setMeta = (attribute, key, content) => {
      if (!content) return;

      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    // Deskripsi aplikasi.
    setMeta("name", "description", description);

    // Warna tema browser.
    setMeta("name", "theme-color", primaryColor);

    // Open Graph.
    setMeta("property", "og:title", shortName);
    setMeta("property", "og:description", description);
    setMeta("property", "og:site_name", organizationName);

    if (profile?.logoUrl) {
      setMeta("property", "og:image", profile.logoUrl);
    }

    // Twitter.
    setMeta("name", "twitter:title", shortName);
    setMeta("name", "twitter:description", description);

    if (profile?.logoUrl) {
      setMeta("name", "twitter:image", profile.logoUrl);
    }

    // Favicon browser.
    if (faviconUrl) {
      let favicon = document.querySelector('link[rel="icon"]');

      if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        document.head.appendChild(favicon);
      }

      favicon.href = faviconUrl;
    }
  }, [organizationProfile, organization, profile, branding]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = {
    organizations,

    activeOrganization,
    activeOrganizationId: activeOrganization?.organizationId || null,

    organizationProfile,
    organization,
    profile,
    branding,

    loading,
    profileLoading,

    selectOrganization,
    loadOrganizations,
    loadOrganizationProfile,
    refreshBranding,
    clearOrganization,
  };

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
}

// ==========================================
// ORGANIZATION HOOK
// ==========================================

export function useOrganization() {
  const context = useContext(OrganizationContext);

  if (!context) {
    throw new Error(
      "useOrganization harus digunakan di dalam OrganizationProvider.",
    );
  }

  return context;
}
