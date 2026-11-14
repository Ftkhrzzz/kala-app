import { Profile, Couple, MoodEntry, LoveTankEntry, PartnerThread, HugRequest, CoolDownSession, ReconciliationLog, DateWheelOption, TimeCapsule, BucketListItem, VaultFolder, VaultItem } from "@/types/database";

export const MOCK_USER: Profile = {
  id: "mock-user-1",
  username: "Kamu",
  partner_id: "mock-user-2",
  passcode_hash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", // 123456
  text_key_hash: "c775e7b757ede630cd0aa1113bd102661ab38829ca52a6422ab782862f268646", // kala-demo
  invite_code: "KALA-KAMU",
  avatar_url: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const MOCK_PARTNER: Profile = {
  id: "mock-user-2",
  username: "Aisha",
  partner_id: "mock-user-1",
  passcode_hash: null,
  text_key_hash: null,
  invite_code: "KALA-AISHA",
  avatar_url: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const MOCK_COUPLE: Couple = {
  id: "mock-couple-1",
  user1_id: "mock-user-1",
  user2_id: "mock-user-2",
  user1_nickname_for_user2: "Aisha Sayang",
  user2_nickname_for_user1: "Mas Ganteng",
  active_cooldown_session_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

// Helper to check if in mock mode
export function isMockMode(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("kala_mock_mode") === "true";
}

export function getActiveMockRole(): "user" | "partner" {
  if (typeof window === "undefined") return "user";
  return (localStorage.getItem("kala_mock_role") as "user" | "partner") || "user";
}

export function switchMockRole(): "user" | "partner" {
  if (typeof window === "undefined") return "user";
  const current = getActiveMockRole();
  const next = current === "user" ? "partner" : "user";
  localStorage.setItem("kala_mock_role", next);
  return next;
}

export function isMockPaired(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem("kala_mock_paired") !== "false";
}

export function setMockPaired(paired: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("kala_mock_paired", paired ? "true" : "false");
}

export function getCurrentMockProfile(): { profile: Profile; partner: Profile | null; couple: Couple | null } {
  const role = getActiveMockRole();
  const paired = isMockPaired();

  let userObj: Profile = { ...MOCK_USER };
  let partnerObj: Profile = { ...MOCK_PARTNER };
  let coupleObj: Couple = { ...MOCK_COUPLE };

  if (typeof window !== "undefined") {
    try {
      const storedUser = localStorage.getItem("kala_mock_user_profile");
      if (storedUser) userObj = { ...userObj, ...JSON.parse(storedUser) };
      const storedPartner = localStorage.getItem("kala_mock_partner_profile");
      if (storedPartner) partnerObj = { ...partnerObj, ...JSON.parse(storedPartner) };
      const storedCouple = localStorage.getItem("kala_mock_couple_profile");
      if (storedCouple) coupleObj = { ...coupleObj, ...JSON.parse(storedCouple) };
    } catch {
      // Ignore JSON parse errors
    }
  }

  const me = role === "partner" ? partnerObj : userObj;
  const part = paired ? (role === "partner" ? userObj : partnerObj) : null;
  const coup = paired ? coupleObj : null;
  return { profile: me, partner: part, couple: coup };
}

export function enableMockMode(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("kala_mock_mode", "true");
  if (!localStorage.getItem("kala_mock_role")) {
    localStorage.setItem("kala_mock_role", "user");
  }
  initMockStorage();
}

export function disableMockMode(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("kala_mock_mode");
  localStorage.removeItem("kala_mock_data");
  localStorage.removeItem("kala_mock_role");
  localStorage.removeItem("kala_mock_paired");
}

interface MockStore {
  moods: MoodEntry[];
  tanks: LoveTankEntry[];
  threads?: PartnerThread[];
  hugs: HugRequest[];
  cooldownSessions: CoolDownSession[];
  reconciliationLogs: ReconciliationLog[];
  dateWheelOptions: DateWheelOption[];
  timeCapsules: TimeCapsule[];
  bucketList: BucketListItem[];
  vaultFolders: VaultFolder[];
  vaultItems: VaultItem[];
}

export function initMockStorage(): void {
  if (typeof window === "undefined") return;
  const existing = localStorage.getItem("kala_mock_data");
  if (existing) return;

  const now = new Date();
  
  // Seed past 7 days of moods & tanks
  const moods: MoodEntry[] = [];
  const tanks: LoveTankEntry[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    d.setHours(12, 0, 0, 0);
    const dateStr = d.toISOString();

    // User mood & tank
    moods.push({
      id: `mood-user-${i}`,
      couple_id: MOCK_COUPLE.id,
      user_id: MOCK_USER.id,
      value: i === 0 ? 4 : (i % 2 === 0 ? 5 : 4),
      note: i === 0 ? "Senang sekali hari ini bisa santai!" : null,
      created_at: dateStr,
    });
    tanks.push({
      id: `tank-user-${i}`,
      couple_id: MOCK_COUPLE.id,
      user_id: MOCK_USER.id,
      value: 80 + (i * 2) % 20,
      note: null,
      created_at: dateStr,
    });

    // Partner mood & tank
    moods.push({
      id: `mood-partner-${i}`,
      couple_id: MOCK_COUPLE.id,
      user_id: MOCK_PARTNER.id,
      value: i === 0 ? 5 : (i % 3 === 0 ? 3 : 5),
      note: i === 0 ? "Terima kasih kopi paginya, sayang ❤️" : null,
      created_at: dateStr,
    });
    tanks.push({
      id: `tank-partner-${i}`,
      couple_id: MOCK_COUPLE.id,
      user_id: MOCK_PARTNER.id,
      value: 85 + (i * 3) % 15,
      note: null,
      created_at: dateStr,
    });
  }

  const initialStore: MockStore = {
    moods,
    tanks,
    threads: [],
    hugs: [
      {
        id: "mock-hug-1",
        couple_id: MOCK_COUPLE.id,
        requester_id: MOCK_PARTNER.id,
        status: "pending",
        requested_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        acknowledged_at: null,
        completed_at: null,
      },
    ],
    cooldownSessions: [],
    reconciliationLogs: [
      {
        id: "mock-rec-1",
        session_id: "mock-session-past",
        couple_id: MOCK_COUPLE.id,
        agreement_text: "Sepakat untuk selalu meluangkan waktu 15 menit sebelum tidur untuk deep talk tanpa membuka gadget.",
        resolved_by_id: MOCK_USER.id,
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    dateWheelOptions: [
      { id: "dw-1", couple_id: MOCK_COUPLE.id, option_text: "Piknik sore santai di taman", is_active: true, created_at: now.toISOString() },
      { id: "dw-2", couple_id: MOCK_COUPLE.id, option_text: "Masak makan malam resep baru berdua", is_active: true, created_at: now.toISOString() },
      { id: "dw-3", couple_id: MOCK_COUPLE.id, option_text: "Movie marathon & selimut hangat", is_active: true, created_at: now.toISOString() },
      { id: "dw-4", couple_id: MOCK_COUPLE.id, option_text: "Stargazing & deep talk malam", is_active: true, created_at: now.toISOString() },
      { id: "dw-5", couple_id: MOCK_COUPLE.id, option_text: "Coba coffee shop aesthetic baru", is_active: true, created_at: now.toISOString() },
      { id: "dw-6", couple_id: MOCK_COUPLE.id, option_text: "Jalan-jalan malam sambil beli es krim", is_active: true, created_at: now.toISOString() },
    ],
    timeCapsules: [
      {
        id: "tc-1",
        couple_id: MOCK_COUPLE.id,
        creator_id: MOCK_USER.id,
        title: "Surat untuk Masa Depan Kita",
        content: "Semoga saat kita membuka surat ini, kita sudah berhasil mengunjungi tempat impian kita dan tetap saling menggenggam tangan erat.",
        reveal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        is_revealed: false,
        created_at: now.toISOString(),
      },
    ],
    bucketList: [
      {
        id: "bl-1",
        couple_id: MOCK_COUPLE.id,
        creator_id: MOCK_USER.id,
        item_text: "Liburan menikmati musim gugur di Kyoto",
        is_completed: false,
        completed_by_id: null,
        completed_at: null,
        created_at: now.toISOString(),
      },
      {
        id: "bl-2",
        couple_id: MOCK_COUPLE.id,
        creator_id: MOCK_PARTNER.id,
        item_text: "Belajar memasak masakan Italia bersama",
        is_completed: true,
        completed_by_id: MOCK_USER.id,
        completed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: now.toISOString(),
      },
      {
        id: "bl-3",
        couple_id: MOCK_COUPLE.id,
        creator_id: MOCK_USER.id,
        item_text: "Mendaki bukit bersama melihat matahari terbit",
        is_completed: false,
        completed_by_id: null,
        completed_at: null,
        created_at: now.toISOString(),
      },
    ],
    vaultFolders: [
      { id: "vf-1", couple_id: MOCK_COUPLE.id, name: "Kenangan Manis", is_hidden: false, created_at: now.toISOString() },
      { id: "vf-2", couple_id: MOCK_COUPLE.id, name: "Catatan Pribadi", is_hidden: true, created_at: now.toISOString() },
    ],
    vaultItems: [
      {
        id: "vi-1",
        couple_id: MOCK_COUPLE.id,
        folder_id: "vf-1",
        uploader_id: MOCK_USER.id,
        file_path: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80",
        file_type: "image",
        caption: "Hari yang sangat berharga bersama kamu",
        is_hidden: false,
        is_highlight: true,
        created_at: now.toISOString(),
      },
      {
        id: "vi-2",
        couple_id: MOCK_COUPLE.id,
        folder_id: "vf-1",
        uploader_id: MOCK_PARTNER.id,
        file_path: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80",
        file_type: "image",
        caption: "Senyum terbaikmu hari ini",
        is_hidden: false,
        is_highlight: true,
        created_at: now.toISOString(),
      },
      {
        id: "vi-3",
        couple_id: MOCK_COUPLE.id,
        folder_id: "vf-1",
        uploader_id: MOCK_USER.id,
        file_path: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80",
        file_type: "image",
        caption: "Saat kita merayakan momen berharga bersama",
        is_hidden: false,
        is_highlight: true,
        created_at: now.toISOString(),
      },
    ],
  };

  localStorage.setItem("kala_mock_data", JSON.stringify(initialStore));
}

export function getMockStore(): MockStore {
  if (typeof window === "undefined") {
    return {
      moods: [],
      tanks: [],
      threads: [],
      hugs: [],
      cooldownSessions: [],
      reconciliationLogs: [],
      dateWheelOptions: [],
      timeCapsules: [],
      bucketList: [],
      vaultFolders: [],
      vaultItems: [],
    };
  }
  const raw = localStorage.getItem("kala_mock_data");
  if (!raw) {
    initMockStorage();
    const stored = JSON.parse(localStorage.getItem("kala_mock_data")!);
    if (!stored.threads) stored.threads = [];
    return stored;
  }
  const parsed = JSON.parse(raw);
  if (!parsed.threads) {
    parsed.threads = [];
  }
  return parsed;
}

export function saveMockStore(store: MockStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("kala_mock_data", JSON.stringify(store));
}

