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
  moodValue: number;
  label?: string;
  emoji?: string;
  message?: string;
  color?: string;
  statusClass?: string;
}

export const HEART_BATTERY_STATUSES: HeartBatteryStatus[] = [
  { min: 85, max: 100, moodValue: 5, color: "#FF7B9C" },
  { min: 65, max: 84, moodValue: 4, color: "#FF7B9C" },
  { min: 40, max: 64, moodValue: 3, color: "#FF7B9C" },
  { min: 0, max: 39, moodValue: 1, color: "#FF7B9C" },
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
