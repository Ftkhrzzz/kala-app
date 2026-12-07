"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { VaultItem, MoodEntry, LoveTankEntry, PartnerThread, CoupleStory } from "@/types/database";
import {
  getHighlightVaultItems,
  getVaultItems,
  toggleHighlightVaultItem,
  uploadVaultFile,
  getPublicMediaUrl,
} from "@/services/vault";
import { getOptimizedMediaUrl } from "@/lib/cloudinary";
import { getTodayPartnerThread, createPartnerThread } from "@/services/mood";
import { getActiveStories } from "@/services/feed";
import { notifyPartnerPush } from "@/services/push";
import { playSound } from "@/lib/sound";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { HeartFillIcon } from "@/components/ui/HeartFillIcon";
import { StoryViewerModal } from "@/components/feature/feed/StoryViewerModal";
import {
  getCached,
  setCached,
  hasCached,
  highlightsCacheKey,
  storiesCacheKey,
  threadCacheKey,
} from "@/lib/appCache";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Heart,
  X,
  Image as ImageIcon,
  Camera,
  MessageCircleHeart,
  Send,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface HeroHighlightsProps {
  partnerMood: MoodEntry | null;
  partnerLoveTank: LoveTankEntry | null;
}

export const HeroHighlights: React.FC<HeroHighlightsProps> = ({
  partnerMood,
  partnerLoveTank,
}) => {
  const { couple, partner, profile, partnerDisplayName } = useAuth();
  const [highlights, setHighlights] = useState<VaultItem[]>(() =>
    couple?.id ? (getCached<VaultItem[]>(highlightsCacheKey(couple.id)) ?? []) : []
  );
  const [hasLoadedHighlights, setHasLoadedHighlights] = useState<boolean>(() =>
    Boolean(couple?.id && hasCached(highlightsCacheKey(couple.id)))
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [allVaultPhotos, setAllVaultPhotos] = useState<VaultItem[]>([]);
  const [isLoadingManage, setIsLoadingManage] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  // Story state (Cerita Pasangan)
  const [partnerStories, setPartnerStories] = useState<CoupleStory[]>(() => {
    if (!couple?.id || !partner?.id) return [];
    const all = getCached<CoupleStory[]>(storiesCacheKey(couple.id)) ?? [];
    return all.filter((s) => s.user_id === partner.id);
  });
  const [storyViewerOpen, setStoryViewerOpen] = useState(false);

  const [thread, setThread] = useState<PartnerThread | null>(() =>
    couple?.id ? (getCached<PartnerThread | null>(threadCacheKey(couple.id)) ?? null) : null
  );
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const loadPartnerStories = useCallback(async () => {
    if (!couple?.id || !partner?.id) return;
    try {
      const all = await getActiveStories(couple.id);
      setCached(storiesCacheKey(couple.id), all);
      setPartnerStories(all.filter((s) => s.user_id === partner.id));
    } catch {
      // silent
    }
  }, [couple?.id, partner?.id]);

  useEffect(() => {
    loadPartnerStories();
    const handler = () => loadPartnerStories();
    window.addEventListener("kala_feed_updated", handler);
    return () => window.removeEventListener("kala_feed_updated", handler);
  }, [loadPartnerStories]);

  const loadThread = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const activeThread = await getTodayPartnerThread(couple.id);
      setThread(activeThread);
      setCached(threadCacheKey(couple.id), activeThread);
    } catch (err) {
      console.error("Error loading partner thread:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadThread();

    const handleThreadUpdate = () => {
      loadThread();
    };

    window.addEventListener("kala_thread_updated", handleThreadUpdate);
    return () => {
      window.removeEventListener("kala_thread_updated", handleThreadUpdate);
    };
  }, [loadThread]);

  const handleSendReply = async () => {
    if (!couple?.id || !replyText.trim()) return;
    setIsSubmittingReply(true);
    try {
      const textToSend = replyText.trim();
      const newThread = await createPartnerThread(couple.id, replyText);
      setThread(newThread);
      setCached(threadCacheKey(couple.id), newThread);
      setIsReplying(false);
      setReplyText("");
      playSound("notify");
      const myName = profile?.username || "Pasanganmu";
      notifyPartnerPush({
        title: "Balasan baru",
        body: `${myName}: ${textToSend}`,
        url: "/",
        tag: "kala-thread",
      });
      toast.success(`Balasan terkirim ke ${partnerDisplayName}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim balasan";
      toast.error(msg);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const loadHighlights = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const items = await getHighlightVaultItems(couple.id);
      setHighlights(items);
      setCached(highlightsCacheKey(couple.id), items);
      setHasLoadedHighlights(true);
      setCurrentIndex((prev) => (prev >= items.length ? 0 : prev));
    } catch (err) {
      console.error("Error loading highlights:", err);
      setHasLoadedHighlights(true);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadHighlights();
    window.addEventListener("kala_vault_updated", loadHighlights);
    return () => window.removeEventListener("kala_vault_updated", loadHighlights);
  }, [loadHighlights]);

  // Auto advance slide every 5 seconds if there are multiple slides
  useEffect(() => {
    if (highlights.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % highlights.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [highlights.length]);

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % highlights.length);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + highlights.length) % highlights.length);
  };

  const openManageModal = async () => {
    if (!couple?.id) return;
    setIsManageModalOpen(true);
    setIsLoadingManage(true);
    try {
      const items = await getVaultItems(couple.id, null, false);
      setAllVaultPhotos(items.filter((i) => i.file_type === "image"));
    } catch {
      toast.error("Gagal memuat foto galeri");
    } finally {
      setIsLoadingManage(false);
    }
  };

  const handleToggleHighlight = async (item: VaultItem) => {
    const nextState = !item.is_highlight;
    try {
      await toggleHighlightVaultItem(item.id, nextState);
      item.is_highlight = nextState;
      setAllVaultPhotos([...allVaultPhotos]);
      await loadHighlights();
      toast.success(
        nextState
          ? "Foto ditambahkan ke sorotan Beranda"
          : "Foto dihapus dari sorotan Beranda"
      );
    } catch {
      toast.error("Gagal mengubah sorotan foto");
    }
  };

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !couple?.id) return;

    setIsUploading(true);
    try {
      const newItem = await uploadVaultFile(file, couple.id, null, false);
      await toggleHighlightVaultItem(newItem.id, true);
      toast.success("Foto baru berhasil diunggah & dijadikan sorotan!");
      await loadHighlights();
      setIsManageModalOpen(false);
    } catch {
      toast.error("Gagal mengunggah foto");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const isSwiping = useRef<boolean>(false);

  const minSwipeDistance = 35;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = null;
    isSwiping.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
    if (touchStartX.current !== null && Math.abs(touchStartX.current - touchEndX.current) > 10) {
      isSwiping.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const distance = touchStartX.current - touchEndX.current;
      if (distance > minSwipeDistance) {
        // Geser ke kiri -> Foto berikutnya
        setCurrentIndex((prev) => (prev + 1) % highlights.length);
      } else if (distance < -minSwipeDistance) {
        // Geser ke kanan -> Foto sebelumnya
        setCurrentIndex((prev) => (prev - 1 + highlights.length) % highlights.length);
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
    setTimeout(() => {
      isSwiping.current = false;
    }, 80);
  };

  const handleCardClick = () => {
    if (isSwiping.current) {
      isSwiping.current = false;
      return;
    }
    openManageModal();
  };

  return (
    <div className="space-y-3">
      {/* 1. Main Hero Carousel Card (Perpindahan Geser Horizontal) */}
      <div
        onClick={handleCardClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative w-full aspect-[16/10] sm:aspect-[21/9] rounded-2xl overflow-hidden bg-surface border border-border/70 shadow-xs group select-none cursor-pointer"
        title="Ketuk untuk kelola atau pilih foto sorotan"
      >
        {highlights.length > 0 ? (
          <>
            {/* Horizontal Slide Track (Perpindahan Geser Mulus, aman untuk iOS Safari) */}
            <div
              className="absolute inset-0 flex transition-transform duration-500 ease-out will-change-transform"
              style={{
                transform: `translateX(-${currentIndex * 100}%)`,
              }}
            >
              {highlights.map((photo) => (
                <div
                  key={photo.id}
                  className="w-full h-full flex-none relative overflow-hidden"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getOptimizedMediaUrl(getPublicMediaUrl(photo.file_path), "view")}
                    alt="Foto Sorotan"
                    className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
                    draggable={false}
                  />
                </div>
              ))}
            </div>

            {/* Left/Right Chevrons (Appear on Hover / Touch) */}
            {highlights.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto Sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Foto Selanjutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Subtle Pagination Dots (only when multiple photos) */}
            {highlights.length > 1 && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 bg-black/30 backdrop-blur-xs px-2.5 py-1 rounded-full pointer-events-auto">
                {highlights.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all drop-shadow-sm ${
                      idx === currentIndex
                        ? "w-4 bg-white shadow-xs"
                        : "w-1.5 bg-white/50 hover:bg-white/80"
                    }`}
                    aria-label={`Foto ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </>
        ) : !hasLoadedHighlights && couple?.id ? (
          <div className="absolute inset-0 bg-surface-muted/50 animate-pulse" />
        ) : (
          /* Empty State */
          <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-surface via-primary/5 to-surface">
            <div className="h-11 w-11 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
              <ImageIcon className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-appText">
              Belum Ada Sorotan
            </h3>
            <div className="flex gap-2 mt-3">
              <Button size="sm" variant="primary" onClick={openManageModal} className="text-xs gap-1.5">
                <Heart className="h-3.5 w-3.5" />
                <span>Pilih Foto</span>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Integrated Clean Partner Status Card */}
      {partner && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-surface border border-border/80 shadow-2xs space-y-2.5">
          {/* Top Row: Partner Info & Love Tank + Quick Direct Hug Button */}
          <div className="flex items-center justify-between gap-3">
            {/* Left: Avatar & Name */}
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Avatar pasangan dengan story ring */}
              <div className="relative shrink-0">
                <button
                  onClick={() => partnerStories.length > 0 && setStoryViewerOpen(true)}
                  disabled={partnerStories.length === 0}
                  className={`block rounded-full transition-transform active:scale-95 ${partnerStories.length > 0 ? "cursor-pointer" : "cursor-default"}`}
                >
                  <div className={`rounded-full p-0.5 ${partnerStories.length > 0 ? "bg-gradient-to-br from-primary to-accent" : "bg-transparent"}`}>
                    <div className={`h-10 w-10 rounded-full overflow-hidden flex items-center justify-center font-bold text-sm text-primary ${partnerStories.length > 0 ? "bg-surface border-0" : "bg-primary/10 border border-border"}`}>
                      {partner.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={partner.avatar_url} alt={partnerDisplayName} className="h-full w-full object-cover" />
                      ) : (
                        <span>{partner.username?.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                  </div>
                </button>
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-status-success border-2 border-surface"></span>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-appText truncate">
                  {partnerDisplayName}
                </p>
              </div>
            </div>

            {/* Right: Heart Battery Indicator */}
            <div className="flex flex-col items-center gap-0.5 shrink-0">
              <HeartFillIcon level={partnerLoveTank?.value ?? 0} size={38} />
              <span className="text-[10px] font-bold text-appText/70">
                {partnerLoveTank ? `${partnerLoveTank.value}%` : "—"}
              </span>
            </div>
          </div>

          {/* Bottom Row: Note from Partner (shown in full without truncation) */}
          {partnerMood?.note && (
            <div className="p-2.5 rounded-xl bg-surface/90 border border-border/60 text-xs text-appText/90 flex items-start gap-2 shadow-2xs">
              <span className="text-accent text-sm leading-none shrink-0 font-serif select-none">“</span>
              <p className="flex-1 break-words italic leading-relaxed text-[11px] sm:text-xs">
                {partnerMood.note}
              </p>
              <span className="text-accent text-sm leading-none shrink-0 font-serif select-none">”</span>
            </div>
          )}

          {/* Active Reply Thread or Offer to Partner */}
          {thread && thread.initiator_id === profile?.id ? (
            <div className="p-2.5 rounded-xl bg-primary/5 border border-primary/20 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-primary font-medium">
                <span className="flex items-center gap-1">
                  <MessageCircleHeart className="h-3.5 w-3.5 text-primary" />
                  <span>Balasanmu:</span>
                </span>
                {thread.status === "open" && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-appText-light bg-surface/90 px-2 py-0.5 rounded-md border border-border/60">
                    <Clock className="h-2.5 w-2.5 animate-spin" />
                    <span>Menunggu respons</span>
                  </span>
                )}
                {thread.status === "in_progress" && (
                  <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 font-medium">
                    Dalam proses aksi ✨
                  </span>
                )}
                {thread.status === "completed" && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-status-success bg-status-success/10 px-2 py-0.5 rounded-md border border-status-success/20 font-bold">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>+{thread.boost_amount}% Pulih</span>
                  </span>
                )}
                {thread.status === "passed" && (
                  <span className="text-[10px] text-appText-light bg-surface/80 px-2 py-0.5 rounded-md border border-border/60">
                    Tidak sekarang
                  </span>
                )}
              </div>

              <p className="text-xs text-appText font-medium bg-surface/80 p-2 rounded-lg border border-border/50 break-words">
                &ldquo;{thread.reply_text}&rdquo;
              </p>

              {thread.reaction && (
                <div className="pt-0.5 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-appText-light">
                      Reaksi {partnerDisplayName}:{" "}
                      <span className="text-sm font-normal">{thread.reaction}</span>
                    </span>
                    {thread.status === "in_progress" && (
                      <span className="text-[10px] text-accent font-medium">
                        Lakukan aksi ✨
                      </span>
                    )}
                  </div>
                  {thread.reaction_text && (
                    <p className="italic text-appText/80 bg-surface/80 p-1.5 rounded-lg border border-border/50 break-words">
                      &ldquo;{thread.reaction_text}&rdquo;
                    </p>
                  )}
                </div>
              )}

              {(thread.status === "completed" || thread.status === "passed") && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setIsReplying(true);
                      setReplyText("");
                    }}
                    className="text-[11px] text-primary font-semibold hover:underline"
                  >
                    Kirim Perhatian Baru
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {/* Reply Action Trigger / Inline Form */}
          {isReplying ? (
            <div className="pt-2 border-t border-border/60">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Tulis balasan untuk ${partnerDisplayName}...`}
                  className="flex-1 min-w-0 bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-1.5 text-xs text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleSendReply}
                  isLoading={isSubmittingReply}
                  disabled={!replyText.trim()}
                  className="text-xs h-7 px-2.5 gap-1 shrink-0"
                >
                  <Send className="h-3 w-3" />
                  <span>Kirim</span>
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setIsReplying(false);
                    setReplyText("");
                  }}
                  className="text-appText-light hover:text-appText p-1"
                  aria-label="Batal"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            (!thread ||
              thread.status === "completed" ||
              thread.status === "passed" ||
              thread.initiator_id !== profile?.id) && (
              <div className="flex items-center justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => setIsReplying(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:text-primary-dark transition-colors bg-primary/10 hover:bg-primary/15 px-2.5 py-1 rounded-lg"
                >
                  <MessageCircleHeart className="h-3.5 w-3.5" />
                  <span>
                    {partnerMood?.note ? "Balas" : "Sapa"}
                  </span>
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* 3. Manage Highlights Modal */}
      {isManageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            className="relative w-full max-w-md rounded-2xl border border-border p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col"
            style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <h3 className="font-semibold text-sm text-appText">
                Sorotan Beranda
              </h3>
              <button
                type="button"
                onClick={() => setIsManageModalOpen(false)}
                className="text-appText-light hover:text-appText p-1 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDirectUpload}
              className="hidden"
            />

            {allVaultPhotos.length > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-appText-light">
                <span>Ketuk foto untuk tampilkan di Beranda.</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  isLoading={isUploading}
                  className="text-xs gap-1 shrink-0"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Upload Baru</span>
                </Button>
              </div>
            )}

            {/* Photos Grid */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
              {isLoadingManage ? (
                <div className="py-12 text-center text-xs text-appText-light">
                  Memuat foto...
                </div>
              ) : allVaultPhotos.length === 0 ? (
                <div className="py-14 text-center space-y-3">
                  <p className="text-xs text-appText-light">
                    Belum ada foto di galeri.
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Upload Foto</span>
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {allVaultPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      onClick={() => handleToggleHighlight(photo)}
                      className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                        photo.is_highlight
                          ? "border-accent ring-2 ring-accent/25 scale-[0.98]"
                          : "border-border/60 opacity-80 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getOptimizedMediaUrl(getPublicMediaUrl(photo.file_path), "thumb")}
                        alt={photo.caption || "Foto"}
                        className="h-full w-full object-cover"
                      />
                      <div
                        className={`absolute top-1.5 right-1.5 h-6 w-6 rounded-full flex items-center justify-center shadow-xs transition-colors ${
                          photo.is_highlight
                            ? "bg-accent text-white"
                            : "bg-black/45 text-white/85"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            photo.is_highlight ? "fill-white text-white" : ""
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-border/60 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsManageModalOpen(false)}
                className="text-xs"
              >
                Selesai
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Story Viewer — terbuka saat avatar pasangan diklik */}
      {storyViewerOpen && partnerStories.length > 0 && (
        <StoryViewerModal
          isOpen={storyViewerOpen}
          stories={partnerStories}
          initialIndex={0}
          onClose={() => setStoryViewerOpen(false)}
          authorName={partnerDisplayName || partner?.username || "Pasangan"}
          authorAvatar={partner?.avatar_url ?? null}
        />
      )}
    </div>
  );
};
