"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";
import { User, Plus, Lock } from "lucide-react";
import { getActiveStories } from "@/services/feed";
import { CoupleStory } from "@/types/database";
import { StoryViewerModal } from "@/components/feature/feed/StoryViewerModal";
import { CreateStoryModal } from "@/components/feature/feed/CreateStoryModal";
import { getCached, setCached, storiesCacheKey } from "@/lib/appCache";

export const TopBar: React.FC = () => {
  const { profile, couple, lockApp } = useAuth();
  const { customization } = useCustomization();

  // Cerita User (Story) State
  const [myStories, setMyStories] = useState<CoupleStory[]>(() => {
    if (!couple?.id || !profile?.id) return [];
    const all = getCached<CoupleStory[]>(storiesCacheKey(couple.id)) ?? [];
    return all.filter((s) => s.user_id === profile.id);
  });
  const [storyViewerOpen, setStoryViewerOpen] = useState(false);
  const [createStoryOpen, setCreateStoryOpen] = useState(false);

  const loadMyStories = useCallback(async () => {
    if (!couple?.id || !profile?.id) return;
    try {
      const all = await getActiveStories(couple.id);
      setCached(storiesCacheKey(couple.id), all);
      setMyStories(all.filter((s) => s.user_id === profile.id));
    } catch {
      // silent
    }
  }, [couple?.id, profile?.id]);

  useEffect(() => {
    loadMyStories();
    const handler = () => loadMyStories();
    window.addEventListener("kala_feed_updated", handler);
    return () => window.removeEventListener("kala_feed_updated", handler);
  }, [loadMyStories]);

  const hasStory = myStories.length > 0;

  return (
    <>
      <header
        className="relative shrink-0 z-40 w-full border-b border-slate-200 dark:border-slate-700 transition-colors pt-safe"
        style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
      >
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2 group">
            <AppBrandIcon
              logo={customization.logo}
              className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform"
              iconClassName="h-5 w-5"
            />
            <span className="font-semibold text-lg text-appText tracking-tight">
              {customization.appName || "Kala"}
            </span>
          </Link>

          {/* Right Section: Kunci Aplikasi & Profil Story */}
          <div className="flex items-center gap-2">
            {profile?.passcode_hash && (
              <button
                type="button"
                onClick={lockApp}
                className="h-9 w-9 rounded-full border border-border/80 bg-surface-muted/60 hover:bg-surface-muted text-appText-light hover:text-primary flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                title="Kunci Aplikasi"
                aria-label="Kunci Aplikasi"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            {/* Profile Avatar — Cerita User & Buat Cerita */}
            <div className="relative">
              <button
                type="button"
                onClick={() => (hasStory ? setStoryViewerOpen(true) : setCreateStoryOpen(true))}
                className="block rounded-full transition-transform active:scale-95 cursor-pointer"
                title={hasStory ? "Lihat ceritamu" : "Buat cerita baru"}
                aria-label={hasStory ? "Lihat ceritamu" : "Buat cerita baru"}
              >
                <div
                  className={`h-9 w-9 rounded-full p-0.5 ${
                    hasStory
                      ? "bg-gradient-to-br from-primary to-accent shadow-xs"
                      : "border border-primary/20 bg-primary/10 hover:border-primary/40"
                  }`}
                >
                  <div className="h-full w-full rounded-full overflow-hidden flex items-center justify-center font-bold text-xs text-primary bg-surface">
                    {profile?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.avatar_url}
                        alt={profile.username || "Kamu"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      profile?.username?.charAt(0).toUpperCase() || <User className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </button>

              {/* Tombol + selalu ada untuk buat cerita baru */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCreateStoryOpen(true);
                }}
                className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-primary text-white flex items-center justify-center shadow-xs border border-surface active:scale-90 hover:scale-110 transition-all cursor-pointer z-10"
                title="Buat cerita baru"
                aria-label="Buat cerita baru"
              >
                <Plus className="h-2.5 w-2.5 stroke-[3]" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Story Viewer Cerita Sendiri */}
      {storyViewerOpen && hasStory && (
        <StoryViewerModal
          isOpen={storyViewerOpen}
          stories={myStories}
          initialIndex={0}
          onClose={() => setStoryViewerOpen(false)}
          authorName={profile?.username || "Kamu"}
          authorAvatar={profile?.avatar_url ?? null}
        />
      )}

      {/* Modal Buat Cerita Baru */}
      {createStoryOpen && (
        <CreateStoryModal
          onClose={() => setCreateStoryOpen(false)}
          onCreated={() => {
            setCreateStoryOpen(false);
            loadMyStories();
          }}
        />
      )}
    </>
  );
};
