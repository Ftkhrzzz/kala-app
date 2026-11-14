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

export type ThreadReaction = "😍" | "🥺" | "🤭" | "🫶" | "🙅";

export interface PartnerThread {
  id: string;
  couple_id: string;
  initiator_id: string;
  receiver_id: string;
  reply_text: string;
  reaction: ThreadReaction | string | null;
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

