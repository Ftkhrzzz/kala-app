"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import { playSound } from "@/lib/sound";
import {
  getCached,
  setCached,
  homeCacheKey,
  moodCacheKey,
  threadCacheKey,
  highlightsCacheKey,
  storiesCacheKey,
  vaultCacheKey,
  HomeCacheData,
} from "@/lib/appCache";
import { getTodayMoodAndLoveTank, getTodayPartnerThread } from "@/services/mood";
import { getActiveStories } from "@/services/feed";
import { getActiveHugRequest } from "@/services/hug";
import { getActiveSession } from "@/services/cooldown";
import { getPledgeInvoices } from "@/services/pledges";
import { getHighlightVaultItems, getVaultFolders, getVaultItems } from "@/services/vault";

async function syncRealtimeTableToCache(
  table: string,
  coupleId: string,
  userId: string
): Promise<void> {
  if (table === "mood_entries" || table === "love_tank_entries") {
    const data = await getTodayMoodAndLoveTank(coupleId, userId);
    setCached(moodCacheKey(coupleId), data);
    window.dispatchEvent(new CustomEvent("kala_thread_updated"));
  } else if (table === "partner_threads") {
    const thread = await getTodayPartnerThread(coupleId);
    setCached(threadCacheKey(coupleId), thread);
    window.dispatchEvent(new CustomEvent("kala_thread_updated"));
  } else if (table === "couple_stories") {
    const stories = await getActiveStories(coupleId);
    setCached(storiesCacheKey(coupleId), stories);
    window.dispatchEvent(new CustomEvent("kala_feed_updated"));
  } else if (table === "hug_requests") {
    const activeHug = await getActiveHugRequest(coupleId);
    const prev = getCached<HomeCacheData>(homeCacheKey(coupleId));
    setCached<HomeCacheData>(homeCacheKey(coupleId), {
      activeHug,
      activeSession: prev?.activeSession ?? null,
      invoices: prev?.invoices ?? [],
    });
    window.dispatchEvent(new CustomEvent("kala_hug_updated"));
  } else if (table === "cool_down_sessions" || table === "pledge_invoices") {
    const [activeSession, invoices] = await Promise.all([
      getActiveSession(coupleId),
      getPledgeInvoices(coupleId),
    ]);
    const prev = getCached<HomeCacheData>(homeCacheKey(coupleId));
    setCached<HomeCacheData>(homeCacheKey(coupleId), {
      activeHug: prev?.activeHug ?? null,
      activeSession,
      invoices,
    });
    window.dispatchEvent(new CustomEvent("kala_cooldown_updated"));
  } else if (table === "vault_items" || table === "vault_folders") {
    const [highlights, folders, publicItems] = await Promise.all([
      getHighlightVaultItems(coupleId),
      getVaultFolders(coupleId),
      getVaultItems(coupleId, null, false),
    ]);
    setCached(highlightsCacheKey(coupleId), highlights);
    setCached(vaultCacheKey(coupleId), { folders, publicItems });
    window.dispatchEvent(new CustomEvent("kala_vault_updated"));
  }
}

const TABLE_EVENT_MAP: Record<string, string> = {
  mood_entries: "kala_thread_updated",
  love_tank_entries: "kala_thread_updated",
  partner_threads: "kala_thread_updated",
  hug_requests: "kala_hug_updated",
  couple_stories: "kala_feed_updated",
  couple_posts: "kala_feed_updated",
  vault_items: "kala_vault_updated",
  vault_folders: "kala_vault_updated",
  cool_down_sessions: "kala_cooldown_updated",
  reconciliation_logs: "kala_cooldown_updated",
  couple_pledges: "kala_cooldown_updated",
  pledge_invoices: "kala_cooldown_updated",
  date_wheel_options: "kala_wheel_updated",
  time_capsules: "kala_plans_updated",
  bucket_list_items: "kala_plans_updated",
  couple_preferences: "kala_notes_updated",
};

const ALL_REFRESH_EVENTS = Array.from(new Set(Object.values(TABLE_EVENT_MAP)));

export function useCoupleRealtime() {
  const { user, couple, partnerDisplayName, refreshUserData } = useAuth();
  const pathname = usePathname();
  const toast = useToast();

  const pathnameRef = useRef(pathname);
  const partnerNameRef = useRef(partnerDisplayName || "Pasangan");
  const toastRef = useRef(toast);
  const coupleIdRef = useRef(couple?.id);

  pathnameRef.current = pathname;
  partnerNameRef.current = partnerDisplayName || "Pasangan";
  toastRef.current = toast;
  coupleIdRef.current = couple?.id;

  useEffect(() => {
    if (!user?.id) return;

    const supabase = createClient();
    const channel = supabase.channel(`kala-realtime-${couple?.id || user.id}`);

    Object.entries(TABLE_EVENT_MAP).forEach(([table, eventName]) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          window.dispatchEvent(new CustomEvent(eventName));
          if (coupleIdRef.current) {
            void syncRealtimeTableToCache(table, coupleIdRef.current, user.id).catch(() => {});
          }

          // Tampilkan notifikasi dalam aplikasi hanya untuk event penting dari pasangan
          const row = (payload.new || {}) as Record<string, unknown>;
          const oldRow = (payload.old || {}) as Record<string, unknown>;
          const name = partnerNameRef.current;
          const currentPath = pathnameRef.current;

          if (
            table === "hug_requests" &&
            payload.eventType === "INSERT" &&
            row.requester_id &&
            row.requester_id !== user.id
          ) {
            playSound("hug");
            if (typeof window !== "undefined" && "vibrate" in navigator) {
              navigator.vibrate([150, 70, 150]);
            }
            if (currentPath !== "/") {
              toastRef.current.notify(`${name} butuh pelukan darimu`, {
                href: "/",
                type: "info",
              });
            }
          } else if (
            table === "hug_requests" &&
            payload.eventType === "UPDATE" &&
            row.status === "acknowledged" &&
            row.requester_id === user.id
          ) {
            playSound("hug");
            if (currentPath !== "/") {
              toastRef.current.notify(`${name} memelukmu balik`, {
                href: "/",
                type: "success",
              });
            }
          } else if (
            table === "cool_down_sessions" &&
            payload.eventType === "INSERT" &&
            row.started_by_id &&
            row.started_by_id !== user.id &&
            !currentPath.startsWith("/cool-down")
          ) {
            playSound("notify");
            toastRef.current.notify(`${name} mengajakmu Deep Talk`, {
              href: "/cool-down",
              type: "info",
            });
          } else if (
            table === "pledge_invoices" &&
            payload.eventType === "INSERT" &&
            row.target_user_id === user.id
          ) {
            playSound("notify");
            toastRef.current.notify(`Tagihan denda baru dari ${name}`, {
              href: "/cool-down?tab=pledges",
              type: "warning",
            });
          } else if (
            table === "pledge_invoices" &&
            payload.eventType === "UPDATE" &&
            row.status === "claimed" &&
            row.issuer_id === user.id
          ) {
            playSound("notify");
            toastRef.current.notify(`${name} klaim sudah bayar denda`, {
              href: "/cool-down?tab=pledges",
              type: "info",
            });
          } else if (
            table === "partner_threads" &&
            payload.eventType === "INSERT" &&
            row.receiver_id === user.id &&
            currentPath !== "/"
          ) {
            playSound("notify");
            toastRef.current.notify(`Balasan baru dari ${name}`, {
              href: "/",
              type: "info",
            });
          } else if (
            table === "couple_stories" &&
            payload.eventType === "INSERT" &&
            row.user_id &&
            row.user_id !== user.id
          ) {
            playSound("notify");
            toastRef.current.notify(`${name} mengunggah cerita baru`, {
              href: "/",
              type: "info",
            });
          } else if (
            table === "vault_items" &&
            payload.eventType === "UPDATE" &&
            row.is_hidden === true &&
            row.delete_requested_by &&
            row.delete_requested_by !== user.id &&
            oldRow.delete_requested_by !== row.delete_requested_by
          ) {
            playSound("notify");
            toastRef.current.notify(`${name} mengajukan hapus item Hidden Vault`, {
              href: "/vault",
              type: "warning",
            });
          } else if (
            table === "reconciliation_logs" &&
            payload.eventType === "UPDATE" &&
            row.delete_requested_by &&
            row.delete_requested_by !== user.id &&
            oldRow.delete_requested_by !== row.delete_requested_by
          ) {
            playSound("notify");
            toastRef.current.notify(`${name} mengajukan hapus arsip Deep Talk`, {
              href: "/cool-down?tab=archive",
              type: "warning",
            });
          }
        }
      );
    });

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          refreshUserData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "couples" },
        (payload) => {
          refreshUserData();
          if (payload.eventType === "UPDATE") {
            const row = (payload.new || {}) as Record<string, unknown>;
            const oldRow = (payload.old || {}) as Record<string, unknown>;
            if (
              row.hidden_password_change_requested_by &&
              row.hidden_password_change_requested_by !== user.id &&
              oldRow.hidden_password_change_requested_by !==
                row.hidden_password_change_requested_by
            ) {
              playSound("notify");
              toastRef.current.notify(
                `${partnerNameRef.current} mengajukan ganti sandi Hidden Vault`,
                { href: "/vault", type: "warning" }
              );
            }
            if (
              row.unlink_requested_by &&
              row.unlink_requested_by !== user.id &&
              oldRow.unlink_requested_by !== row.unlink_requested_by
            ) {
              playSound("notify");
              toastRef.current.notify(
                `${partnerNameRef.current} mengajukan putuskan koneksi`,
                { href: "/settings", type: "warning" }
              );
            }
          }
        }
      )
      .subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshUserData();
        ALL_REFRESH_EVENTS.forEach((eventName) => {
          window.dispatchEvent(new CustomEvent(eventName));
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [user?.id, couple?.id, refreshUserData]);
}
