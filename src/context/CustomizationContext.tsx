"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  AppCustomization,
  AppThemeColor,
  AppLogo,
  AppBgMode,
} from "@/types/customization";
import {
  DEFAULT_CUSTOMIZATION,
  PRESET_THEMES,
} from "@/lib/customizationDefaults";
import { createClient } from "@/lib/supabase/client";

interface CustomizationContextType {
  customization: AppCustomization;
  updateCustomization: (partial: Partial<AppCustomization>) => void;
  resetToDefault: () => void;
  setAppName: (name: string) => void;
  setAppLogo: (logo: AppLogo) => void;
  setThemeColor: (color: AppThemeColor) => void;
  setBgMode: (mode: AppBgMode) => void;
  setCustomBgColor: (hex: string) => void;
  setCustomBgImage: (dataUrl: string, isDark?: boolean) => void;
  setTagline: (tagline: string) => void;
}

const STORAGE_KEY = "kala_customization";

const CustomizationContext = createContext<CustomizationContextType | undefined>(undefined);

export function applyCustomizationToDOM(c: AppCustomization) {
  if (typeof window === "undefined") return;

  const root = document.documentElement;

  // 1. Theme Color CSS Variables
  if (c.themeColor) {
    root.style.setProperty("--color-primary", c.themeColor.primary);
    root.style.setProperty("--color-primary-hover", c.themeColor.hover || c.themeColor.primary);
    root.style.setProperty("--color-primary-light", c.themeColor.light || "#E9D8FD");
    root.style.setProperty("--color-secondary", c.themeColor.secondary || "#D4C9EC");
    root.style.setProperty("--color-accent", c.themeColor.accent || "#FF7B9C");
  }

  // 2. Background Mode CSS Variables & Wallpaper
  const isWallpaper = c.bgMode === "image" && Boolean(c.customBgImage);
  const isDark = c.bgMode === "dark" || (isWallpaper && Boolean(c.isWallpaperDark));
  if (isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  if (isWallpaper && c.customBgImage) {
    document.body.style.backgroundImage = `url("${c.customBgImage}")`;
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundRepeat = "no-repeat";
    document.body.classList.add("has-wallpaper");
  } else {
    document.body.style.backgroundImage = "";
    document.body.style.backgroundSize = "";
    document.body.style.backgroundPosition = "";
    document.body.style.backgroundAttachment = "";
    document.body.style.backgroundRepeat = "";
    document.body.classList.remove("has-wallpaper");
  }

  switch (c.bgMode) {
    case "dark":
      root.style.setProperty("--color-background", "#0F172A");
      root.style.setProperty("--color-surface", "#1E293B");
      root.style.setProperty("--color-surface-solid", "#1E293B");
      root.style.setProperty("--color-surface-muted", "#334155");
      root.style.setProperty("--color-text", "#F8FAFC");
      root.style.setProperty("--color-text-light", "#94A3B8");
      root.style.setProperty("--color-border", "#334155");
      break;
    case "image":
      if (c.isWallpaperDark) {
        root.style.setProperty("--color-background", "transparent");
        root.style.setProperty("--color-surface", "rgba(15, 23, 42, 0.75)");
        root.style.setProperty("--color-surface-solid", "#1E293B");
        root.style.setProperty("--color-surface-muted", "rgba(30, 41, 59, 0.65)");
        root.style.setProperty("--color-text", "#F8FAFC");
        root.style.setProperty("--color-text-light", "#94A3B8");
        root.style.setProperty("--color-border", "rgba(255, 255, 255, 0.12)");
      } else {
        root.style.setProperty("--color-background", "transparent");
        root.style.setProperty("--color-surface", "rgba(255, 255, 255, 0.78)");
        root.style.setProperty("--color-surface-solid", "#FFFFFF");
        root.style.setProperty("--color-surface-muted", "rgba(241, 245, 249, 0.72)");
        root.style.setProperty("--color-text", "#0F172A");
        root.style.setProperty("--color-text-light", "#475569");
        root.style.setProperty("--color-border", "rgba(255, 255, 255, 0.45)");
      }
      break;
    case "light":
    case "warm":
    case "blush":
    case "default":
    default:
      root.style.setProperty("--color-background", "#F8FAFC");
      root.style.setProperty("--color-surface", "#FFFFFF");
      root.style.setProperty("--color-surface-solid", "#FFFFFF");
      root.style.setProperty("--color-surface-muted", "#F1F5F9");
      root.style.setProperty("--color-text", "#1E293B");
      root.style.setProperty("--color-text-light", "#64748B");
      root.style.setProperty("--color-border", "#E2E8F0");
      break;
  }

  // 3. Document Title
  const appName = c.appName?.trim() || "Kala";
  const tagline = c.tagline?.trim();
  document.title = tagline ? `${appName} — ${tagline}` : appName;

  // 4. Meta Theme Color (for mobile browser frame / status bar)
  const targetThemeColor = c.themeColor?.primary || "#6B46C1";
  document.querySelectorAll('meta[name="theme-color"]').forEach((el) => el.remove());
  const metaTheme = document.createElement("meta");
  metaTheme.setAttribute("name", "theme-color");
  metaTheme.setAttribute("content", targetThemeColor);
  document.head.appendChild(metaTheme);

  // 5. Dynamic Favicon, Apple Touch Icon, & Mobile PWA Manifest
  let faviconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
  if (!faviconLink) {
    faviconLink = document.createElement("link");
    faviconLink.rel = "icon";
    document.head.appendChild(faviconLink);
  }

  let appleTouchLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
  if (!appleTouchLink) {
    appleTouchLink = document.createElement("link");
    appleTouchLink.rel = "apple-touch-icon";
    document.head.appendChild(appleTouchLink);
  }

  let appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]') as HTMLMetaElement | null;
  if (!appleTitleMeta) {
    appleTitleMeta = document.createElement("meta");
    appleTitleMeta.name = "apple-mobile-web-app-title";
    document.head.appendChild(appleTitleMeta);
  }
  appleTitleMeta.content = appName;

  if (c.logo?.type === "image" && c.logo.value) {
    const icon192Url =
      c.logo.value.includes("cloudinary.com") && c.logo.value.includes("/image/upload/")
        ? c.logo.value.replace("/image/upload/", "/image/upload/w_192,h_192,c_fill,f_png/")
        : c.logo.value;
    faviconLink.removeAttribute("type");
    faviconLink.href = icon192Url;
    appleTouchLink.href = icon192Url;
  } else if (c.logo?.type === "emoji" && c.logo.value) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${c.logo.value}</text></svg>`;
    faviconLink.type = "image/svg+xml";
    faviconLink.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    appleTouchLink.href = "/icons/icon-192x192.png";
  } else {
    faviconLink.type = "image/svg+xml";
    faviconLink.href = "/icons/icon.svg";
    appleTouchLink.href = "/icons/icon-192x192.png";
  }

  let manifestLink = document.querySelector("link[rel='manifest']") as HTMLLinkElement | null;
  if (!manifestLink) {
    manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    document.head.appendChild(manifestLink);
  }
  const manifestParams = new URLSearchParams();
  manifestParams.set("name", appName);
  if (c.themeColor?.primary) {
    manifestParams.set("theme", c.themeColor.primary);
  }
  if (c.logo?.type === "image" && c.logo.value.startsWith("https://")) {
    manifestParams.set("icon", c.logo.value);
  }
  manifestLink.href = `/api/manifest?${manifestParams.toString()}`;
}

function mergeWithDefaultCustomization(parsed?: Partial<AppCustomization> | null): AppCustomization {
  if (!parsed) return DEFAULT_CUSTOMIZATION;
  return {
    ...DEFAULT_CUSTOMIZATION,
    ...parsed,
    logo: {
      ...DEFAULT_CUSTOMIZATION.logo,
      ...(parsed.logo || {}),
    },
    themeColor: {
      ...DEFAULT_CUSTOMIZATION.themeColor,
      ...(parsed.themeColor || {}),
    },
  };
}

export const CustomizationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customization, setCustomization] = useState<AppCustomization>(DEFAULT_CUSTOMIZATION);
  const pathname = usePathname();

  // Re-sync <meta name="theme-color"> saat berpindah halaman agar bar atas tidak kembali ungu
  useEffect(() => {
    const targetThemeColor = customization.themeColor?.primary || "#6B46C1";
    document.querySelectorAll('meta[name="theme-color"]').forEach((el) => el.remove());
    const metaTheme = document.createElement("meta");
    metaTheme.setAttribute("name", "theme-color");
    metaTheme.setAttribute("content", targetThemeColor);
    document.head.appendChild(metaTheme);
  }, [pathname, customization.themeColor?.primary]);

  const persistToSupabase = useCallback(async (next: AppCustomization) => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase
        .from("profiles")
        .update({ customization: next })
        .eq("id", user.id);
    } catch {
      // silent - localStorage tetap tersimpan sebagai cache
    }
  }, []);

  const applyLocalAndState = useCallback((merged: AppCustomization) => {
    setCustomization(merged);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // silent
    }
    applyCustomizationToDOM(merged);
    window.dispatchEvent(new CustomEvent("kala_customization_updated", { detail: merged }));
  }, []);

  // Load from localStorage first (instant), then sync with Supabase profile
  useEffect(() => {
    let localMerged: AppCustomization | null = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<AppCustomization>;
        localMerged = mergeWithDefaultCustomization(parsed);
        setCustomization(localMerged);
        applyCustomizationToDOM(localMerged);
      } else {
        applyCustomizationToDOM(DEFAULT_CUSTOMIZATION);
      }
    } catch {
      applyCustomizationToDOM(DEFAULT_CUSTOMIZATION);
    }

    const supabase = createClient();

    const syncFromSupabase = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data: row, error } = await supabase
          .from("profiles")
          .select("customization")
          .eq("id", user.id)
          .maybeSingle();

        if (error) return;

        const remoteRaw = row?.customization as Partial<AppCustomization> | null | undefined;
        if (remoteRaw && typeof remoteRaw === "object") {
          const remoteMerged = mergeWithDefaultCustomization(remoteRaw);
          applyLocalAndState(remoteMerged);
        } else if (localMerged) {
          // Jika di database masih kosong tapi di HP/browser ini sudah ada kustomisasi, simpan ke DB
          await persistToSupabase(localMerged);
        }
      } catch {
        // silent
      }
    };

    syncFromSupabase();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        syncFromSupabase();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [applyLocalAndState, persistToSupabase]);

  const saveCustomization = useCallback(
    (next: AppCustomization) => {
      applyLocalAndState(next);
      persistToSupabase(next);
    },
    [applyLocalAndState, persistToSupabase]
  );

  const updateCustomization = useCallback(
    (partial: Partial<AppCustomization>) => {
      setCustomization((prev) => {
        const next: AppCustomization = {
          ...prev,
          ...partial,
          updatedAt: new Date().toISOString(),
        };
        saveCustomization(next);
        return next;
      });
    },
    [saveCustomization]
  );

  const resetToDefault = useCallback(() => {
    saveCustomization(DEFAULT_CUSTOMIZATION);
  }, [saveCustomization]);

  const setAppName = useCallback(
    (name: string) => {
      updateCustomization({ appName: name });
    },
    [updateCustomization]
  );

  const setAppLogo = useCallback(
    (logo: AppLogo) => {
      updateCustomization({ logo });
    },
    [updateCustomization]
  );

  const setThemeColor = useCallback(
    (themeColor: AppThemeColor) => {
      updateCustomization({ themeColor });
    },
    [updateCustomization]
  );

  const setBgMode = useCallback(
    (bgMode: AppBgMode) => {
      updateCustomization({ bgMode });
    },
    [updateCustomization]
  );

  const setCustomBgColor = useCallback(
    (customBgColor: string) => {
      updateCustomization({ bgMode: "custom", customBgColor });
    },
    [updateCustomization]
  );

  const setCustomBgImage = useCallback(
    (customBgImage: string, isDark?: boolean) => {
      updateCustomization({
        bgMode: "image",
        customBgImage,
        ...(isDark !== undefined ? { isWallpaperDark: isDark } : {}),
      });
    },
    [updateCustomization]
  );

  const setTagline = useCallback(
    (tagline: string) => {
      updateCustomization({ tagline });
    },
    [updateCustomization]
  );

  return (
    <CustomizationContext.Provider
      value={{
        customization,
        updateCustomization,
        resetToDefault,
        setAppName,
        setAppLogo,
        setThemeColor,
        setBgMode,
        setCustomBgColor,
        setCustomBgImage,
        setTagline,
      }}
    >
      {children}
    </CustomizationContext.Provider>
  );
};

export function useCustomization() {
  const context = useContext(CustomizationContext);
  if (!context) {
    throw new Error("useCustomization must be used within CustomizationProvider");
  }
  return context;
}
