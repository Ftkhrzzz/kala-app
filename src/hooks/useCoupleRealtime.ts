"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";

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
  const { user, couple, refreshUserData } = useAuth();

  useEffect(() => {
    if (!user?.id) return;

    const supabase = createClient();
    const channel = supabase.channel(`kala-realtime-${couple?.id || user.id}`);

    Object.entries(TABLE_EVENT_MAP).forEach(([table, eventName]) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => {
          window.dispatchEvent(new CustomEvent(eventName));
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
        () => {
          refreshUserData();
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
