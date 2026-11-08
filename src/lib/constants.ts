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

export const NAV_ITEMS = [
  { label: "Home", href: "/", icon: "Home" },
  { label: "Vault", href: "/vault", icon: "Image" },
  { label: "Pelukan", href: "/hug", icon: "Heart" },
  { label: "Cool-Down", href: "/cool-down", icon: "MessageSquareHeart" },
  { label: "Kencan", href: "/date-wheel", icon: "Compass" },
  { label: "Rencana", href: "/capsule-bucket", icon: "Sparkles" },
];

