export const APP_CONFIG = {
  name: "Kala",
  tagline: "Your Private Space, Together",
  description: "Aplikasi privat eksklusif untuk pasangan merawat cinta, kenangan, dan koneksi mendalam.",
  storage: {
    publicVaultBucket: "public_vault",
    hiddenVaultBucket: "hidden_vault",
    avatarsBucket: "avatars",
  },
};

export interface MoodConfig {
  value: number;
  label: string;
  emoji: string;
  description: string;
  color: string;
}

export const MOOD_LEVELS: MoodConfig[] = [
  {
    value: 1,
    label: "Sangat Berat",
    emoji: "😞",
    description: "Merasa lelah, sedih, atau butuh ketenangan",
    color: "#F56565",
  },
  {
    value: 2,
    label: "Kurang Baik",
    emoji: "🙁",
    description: "Ada beban pikiran atau mood menurun",
    color: "#ED8936",
  },
  {
    value: 3,
    label: "Netral",
    emoji: "😐",
    description: "Biasa saja, tenang dan stabil",
    color: "#ECC94B",
  },
  {
    value: 4,
    label: "Baik",
    emoji: "🙂",
    description: "Merasa senang dan berenergi",
    color: "#48BB78",
  },
  {
    value: 5,
    label: "Sangat Bahagia",
    emoji: "🥰",
    description: "Penuh cinta, antusias, dan bersyukur",
    color: "#6B46C1",
  },
];

export interface HeartBatteryStatus {
  min: number;
  max: number;
  label: string;
  emoji: string;
  moodValue: number;
  message: string;
  color: string;
  statusClass: string;
}

export const HEART_BATTERY_STATUSES: HeartBatteryStatus[] = [
  {
    min: 85,
    max: 100,
    label: "Penuh Cinta",
    emoji: "🥰",
    moodValue: 5,
    message: "Lagi berbunga-bunga! Siap kasih limpahan cinta buat kamu 🥰",
    color: "#EC4899",
    statusClass: "text-rose-500",
  },
  {
    min: 65,
    max: 84,
    label: "Tenang & Bahagia",
    emoji: "😊",
    moodValue: 4,
    message: "Hatiku tenang dan bahagia bareng kamu hari ini ✨",
    color: "#8B5CF6",
    statusClass: "text-purple-500",
  },
  {
    min: 40,
    max: 64,
    label: "Mulai Rindu",
    emoji: "🥺",
    moodValue: 3,
    message: "Lagi kangen nih, butuh sedikit perhatian manis dari kamu 🥺",
    color: "#F59E0B",
    statusClass: "text-amber-500",
  },
  {
    min: 0,
    max: 39,
    label: "Baterai Lemah",
    emoji: "🫂",
    moodValue: 1,
    message: "Baterai lemah! Kode darurat butuh pelukan erat & ditemani 🫂⚡",
    color: "#EF4444",
    statusClass: "text-red-500",
  },
];

export function getHeartBatteryStatus(level: number): HeartBatteryStatus {
  return (
    HEART_BATTERY_STATUSES.find((s) => level >= s.min && level <= s.max) ||
    HEART_BATTERY_STATUSES[HEART_BATTERY_STATUSES.length - 1]
  );
}

export const NAV_ITEMS = [
  { label: "Home", href: "/", icon: "Home" },
  { label: "Vault", href: "/vault", icon: "Image" },
  { label: "Cool-Down", href: "/cool-down", icon: "MessageSquareHeart" },
  { label: "Kencan", href: "/date-wheel", icon: "Compass" },
  { label: "Rencana", href: "/capsule-bucket", icon: "Sparkles" },
];
