export interface AppThemeColor {
  id: string;
  name: string;
  primary: string;
  hover: string;
  light: string;
  secondary: string;
  accent: string;
  isCustom?: boolean;
}

export type LogoType = "preset" | "emoji" | "image";

export interface AppLogo {
  type: LogoType;
  value: string;
}

export type AppBgMode = "default" | "light" | "warm" | "blush" | "dark" | "custom" | "image";

export interface AppCustomization {
  appName: string;
  tagline: string;
  logo: AppLogo;
  themeColor: AppThemeColor;
  bgMode: AppBgMode;
  customBgColor?: string;
  customBgImage?: string;
  isWallpaperDark?: boolean;
  updatedAt?: string;
}
