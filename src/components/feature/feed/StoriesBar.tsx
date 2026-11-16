"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getActiveStories } from "@/services/feed";
import { CoupleStory } from "@/types/database";
import { StoryViewerModal } from "./StoryViewerModal";
import { CreateStoryModal } from "./CreateStoryModal";

export function StoriesBar() {
  const { profile, partner, couple, partnerDisplayName } = useAuth();
  const [stories, setStories] = useState<CoupleStory[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerStartIdx, setViewerStartIdx] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  const myStory = stories.find((s) => s.user_id === profile?.id);
  const partnerStory = stories.find((s) => s.user_id === partner?.id);

  const load = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const data = await getActiveStories(couple.id);
      setStories(data);
    } catch {
      // silent
    }
  }, [couple?.id]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("kala_feed_updated", handler);
    return () => window.removeEventListener("kala_feed_updated", handler);
  }, [load]);

  const openViewer = (startUserId: string) => {
    const idx = stories.findIndex((s) => s.user_id === startUserId);
    setViewerStartIdx(Math.max(0, idx));
    setViewerOpen(true);
  };

  const myDisplayName = profile?.username || "Kamu";
  const partnerName = partnerDisplayName || partner?.username || "Pasangan";

  return (
    <>
      {/* Compact inline stories row — cukup berdua, jadi pill kecil horizontal */}
      <div className="flex items-center gap-2 px-1 py-0.5">
        {/* My Story pill */}
        <button
          onClick={() => myStory ? openViewer(profile!.id) : setCreateOpen(true)}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border transition-all active:scale-95 ${
            myStory
              ? "border-primary/50 bg-primary/8 hover:bg-primary/12"
              : "border-dashed border-border/60 bg-surface-muted hover:bg-secondary/20"
          }`}
        >
          {/* Avatar */}
          <div className={`relative h-7 w-7 rounded-full shrink-0 ${myStory ? "ring-2 ring-primary ring-offset-1 ring-offset-surface" : ""}`}>
            <div className="h-full w-full rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt={myDisplayName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-[10px] font-bold text-primary">{myDisplayName.charAt(0).toUpperCase()}</span>
              )}
            </div>
          </div>
          <div className="text-left">
            <p className="text-[11px] font-semibold text-appText leading-none">Ceritamu</p>
            <p className="text-[9px] text-appText-light mt-0.5 leading-none">
              {myStory ? "Aktif 24 jam" : "Tambah cerita"}
            </p>
          </div>
          {!myStory && (
            <Plus className="h-3.5 w-3.5 text-appText-light ml-0.5 shrink-0" />
          )}
        </button>

        {/* Divider dot */}
        {partner && <span className="h-1 w-1 rounded-full bg-border/60 shrink-0" />}

        {/* Partner Story pill */}
        {partner && (
          <button
            onClick={() => partnerStory ? openViewer(partner.id) : undefined}
            disabled={!partnerStory}
            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border transition-all active:scale-95 ${
              partnerStory
                ? "border-accent/50 bg-accent/8 hover:bg-accent/12 cursor-pointer"
                : "border-border/40 bg-surface-muted opacity-60 cursor-default"
            }`}
          >
            <div className={`relative h-7 w-7 rounded-full shrink-0 ${partnerStory ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : ""}`}>
              <div className="h-full w-full rounded-full overflow-hidden bg-accent/10 flex items-center justify-center">
                {partner.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={partner.avatar_url} alt={partnerName} className={`h-full w-full object-cover ${!partnerStory ? "grayscale" : ""}`} />
                ) : (
                  <span className={`text-[10px] font-bold ${partnerStory ? "text-accent" : "text-appText-light"}`}>
                    {partnerName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            <div className="text-left">
              <p className="text-[11px] font-semibold text-appText leading-none">{partnerName.split(" ")[0]}</p>
              <p className="text-[9px] text-appText-light mt-0.5 leading-none">
                {partnerStory ? "Ada cerita baru" : "Belum ada cerita"}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* Story Viewer */}
      {viewerOpen && stories.length > 0 && (
        <StoryViewerModal
          isOpen={viewerOpen}
          stories={stories}
          initialIndex={viewerStartIdx}
          onClose={() => setViewerOpen(false)}
          authorName={
            stories[viewerStartIdx]?.user_id === profile?.id
              ? myDisplayName
              : partnerName
          }
          authorAvatar={
            stories[viewerStartIdx]?.user_id === profile?.id
              ? (profile?.avatar_url ?? null)
              : (partner?.avatar_url ?? null)
          }
        />
      )}

      {/* Create Story */}
      {createOpen && (
        <CreateStoryModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            load();
          }}
        />
      )}
    </>
  );
}
