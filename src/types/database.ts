import { AppCustomization } from "./customization";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Profile {
  id: string;
  username: string;
  partner_id: string | null;
  passcode_hash: string | null;
  text_key_hash: string | null;
  invite_code: string | null;
  avatar_url: string | null;
  customization?: AppCustomization | null;
  created_at: string;
  updated_at: string;
}

export interface Couple {
  id: string;
  user1_id: string;
  user2_id: string;
  user1_nickname_for_user2?: string | null;
  user2_nickname_for_user1?: string | null;
  active_cooldown_session_id: string | null;
  hidden_vault_password_hash?: string | null;
  pending_hidden_password_hash?: string | null;
  hidden_password_change_requested_by?: string | null;
  hidden_password_change_requested_at?: string | null;
  unlink_requested_by?: string | null;
  unlink_requested_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface VaultFolder {
  id: string;
  couple_id: string;
  name: string;
  is_hidden: boolean;
  created_at: string;
}

export interface VaultItem {
  id: string;
  couple_id: string;
  folder_id: string | null;
  uploader_id: string;
  file_path: string;
  file_type: "image" | "video";
  caption: string | null;
  is_hidden: boolean;
  is_highlight?: boolean;
  delete_requested_by?: string | null;
  delete_requested_at?: string | null;
  created_at: string;
}

export interface MoodEntry {
  id: string;
  couple_id: string;
  user_id: string;
  value: number; // 1 to 5
  note: string | null;
  created_at: string;
}

export interface LoveTankEntry {
  id: string;
  couple_id: string;
  user_id: string;
  value: number; // 1 to 100
  note: string | null;
  created_at: string;
}

export type ThreadReaction = "😍" | "🥹" | "😳" | "😤" | "😡" | string;

export interface PartnerThread {
  id: string;
  couple_id: string;
  initiator_id: string;
  receiver_id: string;
  reply_text: string;
  reaction: ThreadReaction | string | null;
  reaction_text?: string | null;
  status: "open" | "in_progress" | "passed" | "completed";
  boost_amount: number | null;
  created_at: string;
  updated_at: string;
}

export interface HugRequest {
  id: string;
  couple_id: string;
  requester_id: string;
  status: "pending" | "acknowledged" | "completed";
  requested_at: string;
  acknowledged_at: string | null;
  completed_at: string | null;
}

export interface SessionPerspective {
  feelings: string; // Apa yang aku rasakan (1 field)
  updated_at?: string;
}

export interface SessionSolution {
  text: string; // Solusi menurut aku
  updated_at?: string;
}

export interface SessionAcknowledgment {
  text: string; // "Aku dengar kamu..."
  updated_at?: string;
}

export interface SessionCompromise {
  text: string; // Usulan kompromi
  updated_at?: string;
}

export interface StructuredCoolDownData {
  perspectives: {
    [userId: string]: SessionPerspective;
  };
  acknowledgments: {
    [userId: string]: SessionAcknowledgment;
  };
  solutions: {
    [userId: string]: SessionSolution;
  };
  compromises?: {
    [userId: string]: SessionCompromise;
  };
  signatures: {
    [userId: string]: {
      signed: boolean;
      signed_at?: string;
    };
  };
}

export interface CouplePledge {
  id: string;
  couple_id: string;
  created_by_id: string;
  pledge_text: string;         // "Tidak akan selingkuh"
  penalty_description: string; // "Denda Rp 500.000"
  penalty_amount?: number;     // opsional, nominal uang
  is_active: boolean;
  delete_requested_by?: string | null; // ID pihak yang mengajukan hapus
  delete_requested_at?: string | null;
  created_at: string;
}

export interface PledgeInvoice {
  id: string;
  couple_id: string;
  pledge_id: string;
  pledge_text: string;
  issuer_id: string;       // yang menagih / korban yang disakiti
  target_user_id: string;  // yang melanggar / yang berutang
  amount: number;          // nominal total denda (Rp)
  paid_amount?: number;    // nominal yang sudah dicicil/dibayar sejauh ini
  note?: string | null;    // catatan pelanggaran
  status: "unpaid" | "claimed" | "paid"; // unpaid: belum lunas, claimed: klaim transfer, paid: lunas
  created_at: string;
  paid_at?: string | null;
}

export interface CouplePreference {
  id: string;
  couple_id: string;
  user_id: string;
  category?: "personal" | "partner"; // 'personal' = Pribadi & Alergi, 'partner' = Sikap & Perlakuan
  type: "like" | "dislike"; // 'like' = Suka/Favorit, 'dislike' = Gasuka/Alergi/Pantangan
  text: string;
  created_at: string;
}

export interface PartnerNote {
  id: string;
  couple_id: string;
  user_id: string; // ID user yang mencatat tentang pasangannya
  content: string; // Isi catatan bebas (notepad)
  updated_at: string;
}

export interface CoolDownSession {
  id: string;
  couple_id: string;
  started_by_id: string;
  status: "active" | "resolved" | "cancelled";
  start_time: string;
  end_time: string | null;
  initial_issue: string | null;
  shared_notes: string | null;
}

export interface ReconciliationLog {
  id: string;
  session_id: string;
  couple_id: string;
  agreement_text: string;
  resolved_by_id: string;
  delete_requested_by?: string | null;
  delete_requested_at?: string | null;
  created_at: string;
}

export interface DateWheelOption {
  id: string;
  couple_id: string;
  option_text: string;
  is_active: boolean;
  created_at: string;
}

export interface TimeCapsule {
  id: string;
  couple_id: string;
  creator_id: string;
  title: string;
  content: string;
  reveal_date: string;
  is_revealed: boolean;
  created_at: string;
}

export type TimeCapsuleItem = TimeCapsule;

export interface BucketListItem {
  id: string;
  couple_id: string;
  creator_id: string;
  item_text: string;
  is_completed: boolean;
  completed_by_id: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface StoryReaction {
  id: string;
  user_id: string;
  reaction: string;
  text?: string | null;
  created_at: string;
}

export interface CoupleStory {
  id: string;
  couple_id: string;
  user_id: string;
  media_url: string;
  media_type: "image" | "video";
  caption?: string | null;
  reactions?: StoryReaction[];
  created_at: string;
  expires_at: string;
  duration?: number | null;
  start_time?: number | null;
}

export interface PostComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface CouplePost {
  id: string;
  couple_id: string;
  author_id: string;
  caption: string;
  media_url?: string | null;
  likes: string[]; // array of user_ids who liked
  comments: PostComment[];
  moment_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string; username: string };
        Update: Partial<Profile>;
      };
      couples: {
        Row: Couple;
        Insert: Partial<Couple> & { user1_id: string; user2_id: string };
        Update: Partial<Couple>;
      };
      vault_folders: {
        Row: VaultFolder;
        Insert: Partial<VaultFolder> & { couple_id: string; name: string };
        Update: Partial<VaultFolder>;
      };
      vault_items: {
        Row: VaultItem;
        Insert: Partial<VaultItem> & {
          couple_id: string;
          uploader_id: string;
          file_path: string;
          file_type: "image" | "video";
        };
        Update: Partial<VaultItem>;
      };
      mood_entries: {
        Row: MoodEntry;
        Insert: Partial<MoodEntry> & {
          couple_id: string;
          user_id: string;
          value: number;
        };
        Update: Partial<MoodEntry>;
      };
      love_tank_entries: {
        Row: LoveTankEntry;
        Insert: Partial<LoveTankEntry> & {
          couple_id: string;
          user_id: string;
          value: number;
        };
        Update: Partial<LoveTankEntry>;
      };
      hug_requests: {
        Row: HugRequest;
        Insert: Partial<HugRequest> & {
          couple_id: string;
          requester_id: string;
        };
        Update: Partial<HugRequest>;
      };
      cool_down_sessions: {
        Row: CoolDownSession;
        Insert: Partial<CoolDownSession> & {
          couple_id: string;
          started_by_id: string;
        };
        Update: Partial<CoolDownSession>;
      };
      reconciliation_logs: {
        Row: ReconciliationLog;
        Insert: Partial<ReconciliationLog> & {
          session_id: string;
          couple_id: string;
          agreement_text: string;
          resolved_by_id: string;
        };
        Update: Partial<ReconciliationLog>;
      };
      date_wheel_options: {
        Row: DateWheelOption;
        Insert: Partial<DateWheelOption> & {
          couple_id: string;
          option_text: string;
        };
        Update: Partial<DateWheelOption>;
      };
      time_capsules: {
        Row: TimeCapsule;
        Insert: Partial<TimeCapsule> & {
          couple_id: string;
          creator_id: string;
          title: string;
          content: string;
          reveal_date: string;
        };
        Update: Partial<TimeCapsule>;
      };
      bucket_list_items: {
        Row: BucketListItem;
        Insert: Partial<BucketListItem> & {
          couple_id: string;
          creator_id: string;
          item_text: string;
        };
        Update: Partial<BucketListItem>;
      };
      couple_stories: {
        Row: CoupleStory;
        Insert: Partial<CoupleStory> & {
          couple_id: string;
          user_id: string;
          media_url: string;
        };
        Update: Partial<CoupleStory>;
      };
      couple_posts: {
        Row: CouplePost;
        Insert: Partial<CouplePost> & {
          couple_id: string;
          author_id: string;
          caption: string;
        };
        Update: Partial<CouplePost>;
      };
      couple_pledges: {
        Row: CouplePledge;
        Insert: Partial<CouplePledge> & {
          couple_id: string;
          created_by_id: string;
          pledge_text: string;
          penalty_description: string;
        };
        Update: Partial<CouplePledge>;
      };
      pledge_invoices: {
        Row: PledgeInvoice;
        Insert: Partial<PledgeInvoice> & {
          couple_id: string;
          pledge_id: string;
          pledge_text: string;
          issuer_id: string;
          target_user_id: string;
          amount: number;
        };
        Update: Partial<PledgeInvoice>;
      };
      couple_preferences: {
        Row: CouplePreference;
        Insert: Partial<CouplePreference> & {
          couple_id: string;
          user_id: string;
          category?: "personal" | "partner";
          type: "like" | "dislike";
          text: string;
        };
        Update: Partial<CouplePreference>;
      };
      partner_notes: {
        Row: PartnerNote;
        Insert: Partial<PartnerNote> & {
          couple_id: string;
          user_id: string;
          content: string;
        };
        Update: Partial<PartnerNote>;
      };
    };
    Functions: {
      pair_with_partner: {
        Args: { target_invite_code: string };
        Returns: string;
      };
      is_couple_member: {
        Args: { c_id: string };
        Returns: boolean;
      };
      get_user_couple_id: {
        Args: { u_id: string };
        Returns: string;
      };
    };
  };
}

