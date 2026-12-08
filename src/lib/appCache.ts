import {
  HugRequest,
  CoolDownSession,
  MoodEntry,
  LoveTankEntry,
  PledgeInvoice,
  PartnerThread,
  VaultFolder,
  VaultItem,
  CoupleStory,
  ReconciliationLog,
  CouplePledge,
  DateWheelOption,
  BucketListItem,
  CouplePreference,
} from "@/types/database";

const memoryCache = new Map<string, unknown>();

export function getCached<T>(key: string): T | undefined {
  return memoryCache.get(key) as T | undefined;
}

export function setCached<T>(key: string, value: T): void {
  memoryCache.set(key, value);
}

export function hasCached(key: string): boolean {
  return memoryCache.has(key);
}

export function deleteCached(key: string): void {
  memoryCache.delete(key);
}

export function clearAppCache(): void {
  memoryCache.clear();
}

export interface HomeCacheData {
  activeHug: HugRequest | null;
  activeSession: CoolDownSession | null;
  invoices: PledgeInvoice[];
}

export interface MoodCacheData {
  myMood: MoodEntry | null;
  partnerMood: MoodEntry | null;
  myLoveTank: LoveTankEntry | null;
  partnerLoveTank: LoveTankEntry | null;
}

export interface VaultCacheData {
  folders: VaultFolder[];
  publicItems: VaultItem[];
}

export interface CoolDownCacheData {
  activeSession: CoolDownSession | null;
  logs: ReconciliationLog[];
  pledges: CouplePledge[];
  invoices: PledgeInvoice[];
}

export interface NotesCacheData {
  preferences: CouplePreference[];
  notepadContent: string;
}

export const homeCacheKey = (coupleId: string) => `home:${coupleId}`;
export const moodCacheKey = (coupleId: string) => `mood:${coupleId}`;
export const threadCacheKey = (coupleId: string) => `thread:${coupleId}`;
export const highlightsCacheKey = (coupleId: string) => `highlights:${coupleId}`;
export const storiesCacheKey = (coupleId: string) => `stories:${coupleId}`;
export const vaultCacheKey = (coupleId: string) => `vault:${coupleId}`;
export const hiddenItemsCacheKey = (coupleId: string) => `hiddenItems:${coupleId}`;
export const HIDDEN_SIGNED_URLS_CACHE_KEY = "hiddenSignedUrls";
export interface CachedSignedUrlEntry {
  url: string;
  expiresAt: number;
}
export const cooldownCacheKey = (coupleId: string) => `cooldown:${coupleId}`;
export const wheelCacheKey = (coupleId: string) => `wheel:${coupleId}`;
export const bucketCacheKey = (coupleId: string) => `bucket:${coupleId}`;
export const notesCacheKey = (coupleId: string, userId?: string) =>
  `notes:${coupleId}:${userId || "me"}`;
