"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { CoupleStory } from "@/types/database";
import { deleteStory } from "@/services/feed";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/utils";
import { X, Trash2 } from "lucide-react";

interface StoryViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  stories: CoupleStory[];
  initialIndex?: number;
  authorName: string;
  authorAvatar?: string | null;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  isOpen,
  onClose,
  stories,
  initialIndex = 0,
  authorName,
  authorAvatar,
}) => {
  const { profile } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const toast = useToast();
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.min(initialIndex, Math.max(0, stories.length - 1)));
      setProgress(0);
      setIsPaused(false);
    }
  }, [isOpen, initialIndex, stories.length]);

  const currentStory = stories[currentIndex];
  const isOwnStory = currentStory && profile ? currentStory.user_id === profile.id : false;
  const isVideo = currentStory?.media_type === "video";
  const storyStartTime = currentStory?.start_time || 0;
  const storyMaxDuration = Math.min(30, currentStory?.duration || 30);

  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
    } else {
      setProgress(0);
      if (videoRef.current) {
        videoRef.current.currentTime = storyStartTime;
      }
    }
  }, [currentIndex, storyStartTime]);

  // Video playback sync for progress & 30s max limit
  const handleVideoLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (storyStartTime > 0) {
      video.currentTime = storyStartTime;
    }
    video.play().catch(() => {});
  }, [storyStartTime]);

  const handleVideoTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;

    const elapsed = Math.max(0, video.currentTime - storyStartTime);
    if (elapsed >= storyMaxDuration || video.ended) {
      handleNext();
    } else {
      setProgress((elapsed / storyMaxDuration) * 100);
    }
  }, [isVideo, storyStartTime, storyMaxDuration, handleNext]);

  // Pause / Resume Video
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;

    if (isPaused) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [isPaused, isVideo]);

  // Image auto-advance timer (5 seconds)
  useEffect(() => {
    if (!isOpen || isPaused || !currentStory || isVideo) return;

    const intervalTime = 50;
    const totalDuration = 5000;
    const step = (intervalTime / totalDuration) * 100;

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + step;
      });
    }, intervalTime);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, isPaused, currentStory, isVideo, handleNext]);

  if (!isOpen || !currentStory) return null;

  const handleDelete = async () => {
    if (!confirm("Hapus cerita ini?")) return;
    try {
      await deleteStory(currentStory.id);
      toast.success("Cerita dihapus.");
      if (stories.length <= 1) {
        onClose();
      } else {
        handleNext();
      }
    } catch {
      toast.error("Gagal menghapus cerita");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col select-none animate-in fade-in duration-150">
      {/* Top Bar: Progress + Author */}
      <div className="shrink-0 p-4 pt-safe z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent space-y-3">
        {/* Progress Bars */}
        <div className="flex items-center gap-1.5 w-full">
          {stories.map((s, idx) => (
            <div key={s.id} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-white transition-all duration-75 ease-linear"
                style={{
                  width:
                    idx < currentIndex
                      ? "100%"
                      : idx === currentIndex
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Author Info & Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full overflow-hidden bg-primary/20 border border-white/40 flex items-center justify-center font-bold text-xs text-white">
              {authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={authorAvatar} alt={authorName} className="h-full w-full object-cover" />
              ) : (
                authorName.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-white tracking-wide">{authorName}</p>
              <p className="text-[10px] text-white/70">{timeAgo(currentStory.created_at)}</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {isOwnStory && (
              <button
                onClick={handleDelete}
                className="p-2 text-white/80 hover:text-red-400 transition-colors cursor-pointer"
                title="Hapus Cerita"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-white/90 hover:text-white transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Media */}
      <div
        className="relative flex-1 min-h-0"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {isVideo ? (
          <video
            ref={videoRef}
            key={currentStory.id}
            src={currentStory.media_url}
            autoPlay
            playsInline
            controls={false}
            onLoadedMetadata={handleVideoLoadedMetadata}
            onTimeUpdate={handleVideoTimeUpdate}
            className="absolute inset-0 w-full h-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentStory.media_url}
            alt="Cerita"
            className="absolute inset-0 w-full h-full object-contain"
          />
        )}

        {/* Caption overlay di atas media, di bawah */}
        {currentStory.caption && (
          <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
            <p className="text-xs text-white text-center leading-relaxed">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Left tap zone */}
        <div
          onClick={(e) => { e.stopPropagation(); handlePrev(); }}
          className="absolute inset-y-0 left-0 w-1/3 z-10 cursor-pointer"
        />
        {/* Right tap zone */}
        <div
          onClick={(e) => { e.stopPropagation(); handleNext(); }}
          className="absolute inset-y-0 right-0 w-1/3 z-10 cursor-pointer"
        />
      </div>
    </div>
  );
};
