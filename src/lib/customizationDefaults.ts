import { AppCustomization, AppThemeColor, AppBgMode } from "@/types/customization";

export const PRESET_THEMES: AppThemeColor[] = [
  {
    id: "ungu-kala",
    name: "Ungu Kala (Default)",
    primary: "#6B46C1",
    hover: "#553C9A",
    light: "#E9D8FD",
    secondary: "#D4C9EC",
    accent: "#FF7B9C",
  },
  {
    id: "mawar",
    name: "Mawar Manis",
    primary: "#E11D48",
    hover: "#BE123C",
    light: "#FFE4E6",
    secondary: "#FCE7F3",
    accent: "#FB7185",
  },
  {
    id: "senja",
    name: "Senja Hangat",
    primary: "#EA580C",
    hover: "#C2410C",
    light: "#FFEDD5",
    secondary: "#FED7AA",
    accent: "#F97316",
  },
  {
    id: "sage",
    name: "Hutan Sage",
    primary: "#059669",
    hover: "#047857",
    light: "#D1FAE5",
    secondary: "#A7F3D0",
    accent: "#10B981",
  },
  {
    id: "bahari",
    name: "Biru Bahari",
    primary: "#0284C7",
    hover: "#0369A1",
    light: "#E0F2FE",
    secondary: "#BAE6FD",
    accent: "#38BDF8",
  },
  {
    id: "indigo",
    name: "Malam Indigo",
    primary: "#4F46E5",
    hover: "#4338CA",
    light: "#EEF2FF",
    secondary: "#E0E7FF",
    accent: "#818CF8",
  },
  {
    id: "madu",
    name: "Madu Emas",
    primary: "#D97706",
    hover: "#B45309",
    light: "#FEF3C7",
    secondary: "#FDE68A",
    accent: "#F59E0B",
  },
];

export interface PresetIconOption {
  id: string;
  label: string;
}

export const PRESET_ICONS: PresetIconOption[] = [
  { id: "heart-handshake", label: "Pelukan & Gandeng" },
  { id: "heart", label: "Hati Romantis" },
  { id: "sparkles", label: "Kilau Bintang" },
  { id: "infinity", label: "Cinta Abadi" },
  { id: "flame", label: "Api Hangat" },
  { id: "moon", label: "Bulan Tenang" },
  { id: "sun", label: "Mentari Terang" },
  { id: "crown", label: "Ratu & Raja" },
  { id: "compass", label: "Kompas Berdua" },
  { id: "coffee", label: "Kopi Bersama" },
];

export const PRESET_EMOJIS: string[] = [
  "💜", "💖", "✨", "💍", "🏡"
];

export interface PresetBgModeOption {
  id: AppBgMode;
  name: string;
  description: string;
  previewBg: string;
}

export const PRESET_BG_MODES: PresetBgModeOption[] = [
  {
    id: "default",
    name: "Putih Bersih",
    description: "Tampilan terang & jernih",
    previewBg: "#F7FAFC",
  },
  {
    id: "warm",
    name: "Krem Hangat",
    description: "Nuansa kertas & nyaman",
    previewBg: "#FBF9F5",
  },
  {
    id: "blush",
    name: "Pastel Blush",
    description: "Nuansa lembut merah muda",
    previewBg: "#FDF6F8",
  },
  {
    id: "dark",
    name: "Soft Dark",
    description: "Teduh & ramah di malam hari",
    previewBg: "#0F172A",
  },
];

export const DEFAULT_CUSTOMIZATION: AppCustomization = {
  appName: "Kala",
  tagline: "Your Private Space, Together",
  logo: {
    type: "preset",
    value: "heart-handshake",
  },
  themeColor: PRESET_THEMES[0],
  bgMode: "default",
};

// Utilities to generate hover/light/accent tints for custom color
function clamp(val: number, min = 0, max = 255): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let clean = hex.replace("#", "");
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function generateThemeFromHex(hex: string, name = "Kustom"): AppThemeColor {
  const rgb = hexToRgb(hex);

  // Hover: 15% darker
  const hover = rgbToHex(rgb.r * 0.82, rgb.g * 0.82, rgb.b * 0.82);

  // Light: 85% lighter towards white
  const light = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.88,
    rgb.g + (255 - rgb.g) * 0.88,
    rgb.b + (255 - rgb.b) * 0.88
  );

  // Secondary: 70% lighter towards white
  const secondary = rgbToHex(
    rgb.r + (255 - rgb.r) * 0.75,
    rgb.g + (255 - rgb.g) * 0.75,
    rgb.b + (255 - rgb.b) * 0.75
  );

  // Accent: complementary or shifted hue
  const accent = rgbToHex(
    clamp(rgb.r + 50),
    clamp(rgb.g * 0.7 + 60),
    clamp(rgb.b * 0.9 + 40)
  );

  return {
    id: `custom-${hex.replace("#", "")}`,
    name,
    primary: hex,
    hover,
    light,
    secondary,
    accent,
    isCustom: true,
  };
}
