import { Profile, Couple, MoodEntry, LoveTankEntry, PartnerThread, HugRequest, CoolDownSession, ReconciliationLog, DateWheelOption, TimeCapsule, BucketListItem, VaultFolder, VaultItem, CoupleStory, CouplePost, CouplePledge, PledgeInvoice, CouplePreference } from "@/types/database";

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
  stories?: CoupleStory[];
  posts?: CouplePost[];
  pledges?: CouplePledge[];
  pledgeInvoices?: PledgeInvoice[];
  preferences?: CouplePreference[];
  partnerNotes?: { [userId: string]: string };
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
    pledges: [
      {
        id: "pledge-1",
        couple_id: MOCK_COUPLE.id,
        created_by_id: MOCK_USER.id,
        pledge_text: "Tidak akan selingkuh dalam bentuk apapun",
        penalty_description: "Denda Rp 500.000 ke yang disakiti",
        penalty_amount: 500000,
        is_active: true,
        created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pledge-2",
        couple_id: MOCK_COUPLE.id,
        created_by_id: MOCK_PARTNER.id,
        pledge_text: "Tidak bohong soal lokasi atau keberadaan",
        penalty_description: "Denda Rp 100.000 + wajib cerita jujur",
        penalty_amount: 100000,
        is_active: true,
        created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    pledgeInvoices: [
      {
        id: "inv-1",
        couple_id: MOCK_COUPLE.id,
        pledge_id: "pledge-1",
        pledge_text: "Tidak akan selingkuh dalam bentuk apapun",
        issuer_id: MOCK_USER.id,
        target_user_id: MOCK_PARTNER.id,
        amount: 500000,
        note: "Pelanggaran chat rahasia",
        status: "unpaid",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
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
    stories: [
      {
        id: "story-1",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        media_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
        media_type: "image",
        caption: "Kangen banget sama kamu hari ini ✨",
        reactions: [
          {
            id: "sr-1",
            user_id: MOCK_USER.id,
            reaction: "🥰",
            text: "Kangen juga sayangg!",
            created_at: now.toISOString(),
          },
        ],
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 jam lalu
        expires_at: new Date(Date.now() + 22 * 60 * 60 * 1000).toISOString(),
      },
    ],
    posts: [
      {
        id: "post-1",
        couple_id: MOCK_COUPLE.id,
        author_id: MOCK_PARTNER.id,
        caption: "Terima kasih udah selalu ada buat aku, nemenin di hari-hari yang capek. Happy with you selalu ❤️",
        media_url: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80",
        likes: [MOCK_USER.id],
        comments: [
          {
            id: "cmt-1",
            post_id: "post-1",
            user_id: MOCK_USER.id,
            content: "Sama-sama sayangg, apapun buat kamu ❤️",
            created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
          },
        ],
        moment_date: new Date().toISOString().split("T")[0],
        created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      },
    ],
    preferences: [
      // Kamu - Pribadi & Alergi
      {
        id: "pref-1",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "personal",
        type: "like",
        text: "Kopi susu gula aren dingin pas sore-sore",
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-2",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "personal",
        type: "like",
        text: "Mie ayam kuah kental banyak bawang goreng",
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-3",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "personal",
        type: "dislike",
        text: "Alergi udang & seafood tertentu (bikin gatal-gatal)",
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-4",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "personal",
        type: "dislike",
        text: "Gasuka sayur pare dan makanan yang pahit",
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      // Kamu - Sikap & Perlakuan
      {
        id: "pref-5",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "partner",
        type: "like",
        text: "Dielus kepalanya pas lagi capek atau ngantuk",
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-6",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "partner",
        type: "dislike",
        text: "Dibalas chat cuma huruf 'Y' doang",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-7",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_USER.id,
        category: "partner",
        type: "dislike",
        text: "Ditinggal tidur pas lagi ngobrolin hal penting",
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
      // Aisha (Partner) - Pribadi & Alergi
      {
        id: "pref-8",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "personal",
        type: "like",
        text: "Matcha latte less sugar & es krim dark chocolate",
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-9",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "personal",
        type: "dislike",
        text: "Alergi debu & bulu kucing tertentu",
        created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-10",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "personal",
        type: "dislike",
        text: "Gasuka makanan terlalu pedas (asam lambung sensitif)",
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      // Aisha (Partner) - Sikap & Perlakuan
      {
        id: "pref-11",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "partner",
        type: "like",
        text: "Dipeluk erat pas lagi bad mood atau pms",
        created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-12",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "partner",
        type: "like",
        text: "Dikasih kabar singkat sebelum pergi nongkrong",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "pref-13",
        couple_id: MOCK_COUPLE.id,
        user_id: MOCK_PARTNER.id,
        category: "partner",
        type: "dislike",
        text: "Dibanding-bandingkan dengan orang lain",
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    partnerNotes: {
      [MOCK_USER.id]: `Ukuran sepatu: 37-38
Ukuran baju: S - M
Warna favorit: Sage green & baby blue

Makanan & Minuman:
- Suka matcha latte less sugar & dark chocolate
- Suka mie ayam kuah kental banyak bawang goreng
- Pantangan: gasuka seledri & sayur pare

Alergi & Sensitivitas:
- Alergi debu & bulu kucing tertentu
- Lambung sensitif: gabisa makanan yang kelewat pedas

Catatan kecil:
- Kalau lagi capek atau bad mood, suka dibeliin es krim cokelat`,
      [MOCK_PARTNER.id]: `Ukuran kemeja: L
Ukuran sepatu: 42

Favorit:
- Kopi susu gula aren dingin pas sore-sore
- Nasi goreng pedas sedang pake telur ceplok

Alergi & Pantangan:
- Alergi udang & seafood tertentu (bikin gatal)
- Gasuka makanan yang terlalu manis bikin enek

Catatan:
- Kalau lagi pusing atau ngantuk suka dielus kepalanya`,
    },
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
      stories: [],
      posts: [],
      pledges: [],
      pledgeInvoices: [],
      preferences: [],
      partnerNotes: {},
    };
  }
  const raw = localStorage.getItem("kala_mock_data");
  if (!raw) {
    initMockStorage();
    const stored = JSON.parse(localStorage.getItem("kala_mock_data")!);
    if (!stored.threads) stored.threads = [];
    if (!stored.stories) stored.stories = [];
    if (!stored.posts) stored.posts = [];
    if (!stored.pledges) stored.pledges = [];
    if (!stored.pledgeInvoices) stored.pledgeInvoices = [];
    if (!stored.preferences) stored.preferences = [];
    if (!stored.partnerNotes) stored.partnerNotes = {};
    return stored;
  }
  const parsed = JSON.parse(raw);
  if (!parsed.threads) {
    parsed.threads = [];
  }
  if (!parsed.stories) {
    parsed.stories = [];
  }
  if (!parsed.posts) {
    parsed.posts = [];
  }
  if (!parsed.pledges) {
    parsed.pledges = [];
  }
  if (!parsed.pledgeInvoices) {
    parsed.pledgeInvoices = [];
  }
  if (!parsed.preferences) {
    parsed.preferences = [];
  }
  if (!parsed.partnerNotes) {
    parsed.partnerNotes = {};
  }
  return parsed;
}

export function saveMockStore(store: MockStore): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("kala_mock_data", JSON.stringify(store));
}

