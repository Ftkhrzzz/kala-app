import { User } from "@supabase/supabase-js";
import {
  Profile,
  Couple,
  MoodEntry,
  LoveTankEntry,
  VaultFolder,
  CouplePledge,
  DateWheelOption,
  BucketListItem,
} from "@/types/database";

const LOCAL_DEMO_STORAGE_KEY = "kala_local_demo";

export function isLocalDevHost(): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export function isLocalDemoActive(): boolean {
  if (!isLocalDevHost()) return false;
  try {
    return localStorage.getItem(LOCAL_DEMO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function enableLocalDemo(): void {
  if (!isLocalDevHost()) return;
  try {
    localStorage.setItem(LOCAL_DEMO_STORAGE_KEY, "1");
  } catch {
    // ignore
  }
}

export function disableLocalDemo(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_DEMO_STORAGE_KEY);
  } catch {
    // ignore
  }
}

const NOW_ISO = new Date().toISOString();

export const LOCAL_DEMO_USER: User = {
  id: "demo-user-1",
  app_metadata: {},
  user_metadata: { full_name: "Revan" },
  aud: "authenticated",
  created_at: NOW_ISO,
  email: "demo@localhost.kala",
} as User;

export const LOCAL_DEMO_PROFILE: Profile = {
  id: "demo-user-1",
  username: "Revan",
  partner_id: "demo-user-2",
  // Passcode demo: "123456" | Kunci cadangan demo: "kala"
  passcode_hash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
  text_key_hash: "e15289f2628264a22b86b8f9f77a516f6c3da6605236c10b7bb40352c587fc77",
  invite_code: "DEMO1234",
  avatar_url: null,
  created_at: NOW_ISO,
  updated_at: NOW_ISO,
};

export const LOCAL_DEMO_PARTNER: Profile = {
  id: "demo-user-2",
  username: "Vara",
  partner_id: "demo-user-1",
  passcode_hash: null,
  text_key_hash: null,
  invite_code: "VARA1234",
  avatar_url: null,
  created_at: NOW_ISO,
  updated_at: NOW_ISO,
};

export const LOCAL_DEMO_COUPLE: Couple = {
  id: "demo-couple-1",
  user1_id: "demo-user-1",
  user2_id: "demo-user-2",
  user1_nickname_for_user2: "Vara",
  user2_nickname_for_user1: "Revan",
  active_cooldown_session_id: null,
  // Sandi Hidden Vault demo: "Kala@123"
  hidden_vault_password_hash: "b16edb2e48f2933c072ecd9f4bf7898c9aa4cb83858b4a04792a9444251c2638",
  created_at: NOW_ISO,
  updated_at: NOW_ISO,
};

export const LOCAL_DEMO_MOOD_DATA: {
  myMood: MoodEntry | null;
  partnerMood: MoodEntry | null;
  myLoveTank: LoveTankEntry | null;
  partnerLoveTank: LoveTankEntry | null;
} = {
  myMood: {
    id: "demo-mood-1",
    couple_id: "demo-couple-1",
    user_id: "demo-user-1",
    value: 4,
    note: "Hari ini cukup tenang",
    created_at: NOW_ISO,
  },
  partnerMood: {
    id: "demo-mood-2",
    couple_id: "demo-couple-1",
    user_id: "demo-user-2",
    value: 5,
    note: "Kangen ketemu nanti malam",
    created_at: NOW_ISO,
  },
  myLoveTank: {
    id: "demo-tank-1",
    couple_id: "demo-couple-1",
    user_id: "demo-user-1",
    value: 85,
    note: null,
    created_at: NOW_ISO,
  },
  partnerLoveTank: {
    id: "demo-tank-2",
    couple_id: "demo-couple-1",
    user_id: "demo-user-2",
    value: 90,
    note: null,
    created_at: NOW_ISO,
  },
};

export const LOCAL_DEMO_FOLDERS: VaultFolder[] = [
  {
    id: "demo-folder-1",
    couple_id: "demo-couple-1",
    name: "Kenangan Kita",
    is_hidden: false,
    created_at: NOW_ISO,
  },
];

export const LOCAL_DEMO_PLEDGES: CouplePledge[] = [
  {
    id: "demo-pledge-1",
    couple_id: "demo-couple-1",
    created_by_id: "demo-user-1",
    pledge_text: "Selalu jujur dan terbuka kalau ada yang mengganjal",
    penalty_description: "Traktir es krim / kopi favorit",
    penalty_amount: 50000,
    is_active: true,
    created_at: NOW_ISO,
  },
];

export const LOCAL_DEMO_WHEEL_OPTIONS: DateWheelOption[] = [
  {
    id: "demo-wheel-1",
    couple_id: "demo-couple-1",
    option_text: "Nonton film bareng",
    is_active: true,
    created_at: NOW_ISO,
  },
  {
    id: "demo-wheel-2",
    couple_id: "demo-couple-1",
    option_text: "Ngopi sore",
    is_active: true,
    created_at: NOW_ISO,
  },
  {
    id: "demo-wheel-3",
    couple_id: "demo-couple-1",
    option_text: "Jalan malam cari es krim",
    is_active: true,
    created_at: NOW_ISO,
  },
];

export const LOCAL_DEMO_BUCKET_ITEMS: BucketListItem[] = [
  {
    id: "demo-bucket-1",
    couple_id: "demo-couple-1",
    creator_id: "demo-user-1",
    item_text: "Piknik sore berdua",
    is_completed: false,
    completed_by_id: null,
    completed_at: null,
    created_at: NOW_ISO,
  },
];

export const LOCAL_DEMO_NOTE =
  "Ukuran baju: M\nMinuman favorit: Matcha latte less sugar";
