"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { VaultItem, MoodEntry, LoveTankEntry } from "@/types/database";
import {
  getHighlightVaultItems,
  getVaultItems,
  toggleHighlightVaultItem,
  uploadVaultFile,
  getPublicMediaUrl,
} from "@/services/vault";
import { sendHugRequest } from "@/services/hug";
import confetti from "canvas-confetti";
import { MOOD_LEVELS } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Star,
  Check,
  X,
  Heart,
  Image as ImageIcon,
  Camera,
} from "lucide-react";

interface HeroHighlightsProps {
  partnerMood: MoodEntry | null;
  partnerLoveTank: LoveTankEntry | null;
}

export const HeroHighlights: React.FC<HeroHighlightsProps> = ({
  partnerMood,
  partnerLoveTank,
}) => {
  const { couple, partner, partnerDisplayName } = useAuth();
  const [highlights, setHighlights] = useState<VaultItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [allVaultPhotos, setAllVaultPhotos] = useState<VaultItem[]>([]);
  const [isLoadingManage, setIsLoadingManage] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSendingHug, setIsSendingHug] = useState(false);
  const [hugSentAnim, setHugSentAnim] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const handleQuickHug = async () => {
    if (!couple?.id) return;
    setIsSendingHug(true);
    try {
      await sendHugRequest(couple.id);
      setHugSentAnim(true);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#FF7B9C", "#6B46C1", "#E57373"],
      });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
      toast.success(`Pelukan hangat terkirim ke ponsel ${partnerDisplayName}!`);
      setTimeout(() => setHugSentAnim(false), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim pelukan";
      toast.error(msg);
    } finally {
      setIsSendingHug(false);
    }
  };

  const loadHighlights = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const items = await getHighlightVaultItems(couple.id);
      setHighlights(items);
      if (currentIndex >= items.length) {
        setCurrentIndex(0);
      }
    } catch (err) {
      console.error("Error loading highlights:", err);
    }
  }, [couple?.id, currentIndex]);

  useEffect(() => {
    loadHighlights();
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

  const activePhoto = highlights[currentIndex] || null;
  const partnerMoodConfig = MOOD_LEVELS.find((m) => m.value === partnerMood?.value);

  return (
    <div className="space-y-3">
      {/* 1. Main Hero Carousel Card */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[21/9] rounded-2xl overflow-hidden bg-surface border border-border/70 shadow-xs group select-none">
        {activePhoto ? (
          <>
            {/* Background Image with soft gradient overlay */}
            <div
              className="absolute inset-0 bg-cover bg-center transition-all duration-700 transform scale-100 group-hover:scale-102"
              style={{
                backgroundImage: `url(${getPublicMediaUrl(activePhoto.file_path)})`,
              }}
            />
            {/* Subtle Vignette & Gradient for Text Legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30" />

            {/* Top Navigation Controls */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-[11px] font-medium border border-white/10 shadow-xs">
                <Star className="h-3 w-3 text-amber-300 fill-amber-300" />
                <span>Momen Sorotan</span>
                {highlights.length > 1 && (
                  <span className="opacity-80 ml-0.5">
                    {currentIndex + 1}/{highlights.length}
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={openManageModal}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-white text-[11px] font-medium border border-white/10 transition-all active:scale-95 shadow-xs"
                title="Kelola Foto Sorotan Beranda"
              >
                <Sparkles className="h-3 w-3 text-amber-300" />
                <span>Pilih Foto</span>
              </button>
            </div>

            {/* Left/Right Chevrons (Appear on Hover / Touch) */}
            {highlights.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto Sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity z-10"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Foto Selanjutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity z-10"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}

            {/* Bottom Caption & Pagination Dots */}
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between z-10 text-white">
              <div className="max-w-[75%] space-y-0.5">
                {activePhoto.caption && (
                  <p className="text-xs sm:text-sm font-medium line-clamp-1 drop-shadow-md">
                    {activePhoto.caption}
                  </p>
                )}
              </div>

              {/* Dots */}
              {highlights.length > 1 && (
                <div className="flex items-center gap-1.5 pb-0.5">
                  {highlights.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === currentIndex
                          ? "w-4 bg-white"
                          : "w-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                      aria-label={`Slide ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-surface via-primary/5 to-surface">
            <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
              <ImageIcon className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-appText">
              Belum Ada Foto Sorotan
            </h3>
            <p className="text-xs text-appText-light mt-0.5 max-w-xs">
              Pilih momen favorit berdua untuk ditampilkan di slide utama Beranda.
            </p>
            <div className="flex gap-2 mt-3">
              <Button size="sm" variant="primary" onClick={openManageModal} className="text-xs gap-1.5">
                <Star className="h-3.5 w-3.5" />
                <span>Pilih dari Galeri</span>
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
              <div className="relative shrink-0">
                <div className="h-10 w-10 rounded-full overflow-hidden bg-primary/10 border border-border flex items-center justify-center font-bold text-sm text-primary">
                  {partner.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={partner.avatar_url}
                      alt={partnerDisplayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{partner.username?.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-status-success border-2 border-surface"></span>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-appText truncate">
                  {partnerDisplayName}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-xs">
                    {partnerMoodConfig ? partnerMoodConfig.emoji : "⏳"}
                  </span>
                  <span className="text-xs font-medium text-appText-light">
                    {partnerMoodConfig ? partnerMoodConfig.label : "Belum mengisi mood"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Love Tank Indicator & Direct One-Click Hug Button */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-appText">
                  <Heart className="h-3 w-3 text-accent fill-accent" />
                  <span>{partnerLoveTank ? `${partnerLoveTank.value}%` : "—"}</span>
                </div>
                <div className="w-16 sm:w-20 bg-border/60 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div
                    className="bg-accent h-full rounded-full transition-all duration-500"
                    style={{ width: `${partnerLoveTank?.value || 0}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleQuickHug}
                disabled={isSendingHug}
                className={`relative h-9 w-9 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 ${
                  hugSentAnim
                    ? "bg-accent text-white scale-110 shadow-md ring-4 ring-accent/30"
                    : "bg-accent/10 hover:bg-accent/20 text-accent border border-accent/30 hover:scale-105"
                }`}
                title="Kirim Pelukan Langsung"
                aria-label="Kirim Pelukan Langsung Sekali Klik"
              >
                <Heart
                  className={`h-4.5 w-4.5 ${
                    hugSentAnim
                      ? "fill-white text-white animate-pulse"
                      : "fill-accent text-accent"
                  }`}
                />
              </button>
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
        </div>
      )}

      {/* 3. Manage Highlights Modal */}
      {isManageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-surface border border-border p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-1 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                <h3 className="font-semibold text-sm text-appText">
                  Kelola Foto Sorotan Beranda
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsManageModalOpen(false)}
                className="text-appText-light hover:text-appText p-1"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-appText-light">
              <span>Klik tanda ⭐ pada foto untuk menampilkan di Beranda.</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleDirectUpload}
                className="hidden"
              />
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

            {/* Photos Grid */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
              {isLoadingManage ? (
                <div className="py-12 text-center text-xs text-appText-light">
                  Memuat foto...
                </div>
              ) : allVaultPhotos.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-xs text-appText-light">
                    Belum ada foto di galeri bersama.
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Upload Foto Pertama</span>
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
                          ? "border-primary ring-2 ring-primary/20 scale-[0.98]"
                          : "border-border/60 opacity-80 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getPublicMediaUrl(photo.file_path)}
                        alt={photo.caption || "Foto"}
                        className="h-full w-full object-cover"
                      />
                      <div
                        className={`absolute top-1.5 right-1.5 h-6 w-6 rounded-full flex items-center justify-center shadow-xs transition-colors ${
                          photo.is_highlight
                            ? "bg-primary text-white"
                            : "bg-black/40 text-white/80"
                        }`}
                      >
                        {photo.is_highlight ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Star className="h-3 w-3" />
                        )}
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
    </div>
  );
};
