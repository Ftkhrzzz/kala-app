"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { MoodEntry, LoveTankEntry, PartnerThread, ThreadReaction } from "@/types/database";
import {
  getTodayMoodAndLoveTank,
  saveMood,
  saveLoveTank,
  getTodayPartnerThread,
  reactToPartnerThread,
  completePartnerThread,
} from "@/services/mood";
import { getHeartBatteryStatus } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import {
  Edit3,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  BatteryCharging,
  CheckCircle2,
  X,
} from "lucide-react";
import { HeartFillIcon } from "@/components/ui/HeartFillIcon";
import { MoodTrendChart } from "./MoodTrendChart";
import confetti from "canvas-confetti";

const REACTION_EMOJIS: ThreadReaction[] = ["😍", "🥹", "😳", "😤", "😡"];

export const MoodMeter: React.FC = () => {
  const { couple, profile, partnerDisplayName } = useAuth();
  const [myMood, setMyMood] = useState<MoodEntry | null>(null);
  const [myLoveTank, setMyLoveTank] = useState<LoveTankEntry | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [showTrendChart, setShowTrendChart] = useState(false);

  const [tankLevel, setTankLevel] = useState<number>(85);
  const [moodNote, setMoodNote] = useState<string>("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Partner Thread State (Incoming Reply & Recovery)
  const [thread, setThread] = useState<PartnerThread | null>(null);
  const [isReacting, setIsReacting] = useState(false);
  const [selectedReactionEmoji, setSelectedReactionEmoji] = useState<ThreadReaction | null>(null);
  const [reactionReplyText, setReactionReplyText] = useState("");
  const [isBoostingOpen, setIsBoostingOpen] = useState(false);
  const [boostAmount, setBoostAmount] = useState<number>(20);
  const [isSavingBoost, setIsSavingBoost] = useState(false);

  const toast = useToast();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const data = await getTodayMoodAndLoveTank(couple.id);
      setMyMood(data.myMood);
      setMyLoveTank(data.myLoveTank);

      if (data.myLoveTank) {
        setTankLevel(data.myLoveTank.value);
      }
      if (data.myMood?.note) {
        setMoodNote(data.myMood.note);
      }
    } catch (err) {
      console.error("Error loading battery data:", err);
    }
  }, [couple?.id]);

  const loadThread = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const activeThread = await getTodayPartnerThread(couple.id);
      setThread(activeThread);
    } catch (err) {
      console.error("Error loading thread in MoodMeter:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadThread();

    const handleThreadUpdate = () => {
      loadThread();
      loadData();
    };

    window.addEventListener("kala_thread_updated", handleThreadUpdate);
    return () => {
      window.removeEventListener("kala_thread_updated", handleThreadUpdate);
    };
  }, [loadThread, loadData]);

  const handleSendReaction = async () => {
    if (!thread) return;
    if (!selectedReactionEmoji && !reactionReplyText.trim()) return;

    setIsReacting(true);
    try {
      const updated = await reactToPartnerThread(
        thread.id,
        selectedReactionEmoji,
        reactionReplyText.trim() || null
      );
      setThread(updated);
      setSelectedReactionEmoji(null);
      setReactionReplyText("");
      toast.success(
        selectedReactionEmoji
          ? `Reaksi ${selectedReactionEmoji} terkirim ke ${partnerDisplayName}!`
          : `Balasan terkirim ke ${partnerDisplayName}!`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim reaksi";
      toast.error(msg);
    } finally {
      setIsReacting(false);
    }
  };

  const handleConfirmBoost = async () => {
    if (!thread) return;
    setIsSavingBoost(true);
    const currentVal = myLoveTank?.value ?? tankLevel;
    const maxBoost = Math.max(5, 100 - currentVal);
    const amountToBoost = Math.min(boostAmount, maxBoost);

    try {
      const res = await completePartnerThread(thread.id, amountToBoost);
      setThread(res.thread);
      setTankLevel(res.newTankValue);
      setIsBoostingOpen(false);
      confetti({
        particleCount: 85,
        spread: 65,
        origin: { y: 0.65 },
      });
      toast.success(
        `Heart Battery kamu bertambah +${amountToBoost}%! (Sekarang ${res.newTankValue}%)`
      );
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memulihkan baterai";
      toast.error(msg);
    } finally {
      setIsSavingBoost(false);
    }
  };

  useEffect(() => {
    loadData();

    if (!couple?.id || isMockMode()) return;

    const channel = supabase
      .channel(`heart-battery-${couple.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "love_tank_entries",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "mood_entries",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [couple?.id, loadData, supabase]);

  const handleSave = async () => {
    if (!couple?.id) {
      toast.error("Hubungkan akun dengan pasangan terlebih dahulu.");
      return;
    }
    setIsSaving(true);
    const status = getHeartBatteryStatus(tankLevel);
    const noteToSave = moodNote.trim();

    try {
      const [savedTank, savedMood] = await Promise.all([
        saveLoveTank(couple.id, tankLevel),
        saveMood(couple.id, status.moodValue, noteToSave || undefined),
      ]);
      setMyLoveTank(savedTank);
      setMyMood(savedMood);
      toast.success("Heart Battery berhasil disimpan!");
      setIsExpanded(false);
      setIsNoteOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan Heart Battery";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setTankLevel(myLoveTank?.value ?? 85);
    setMoodNote(myMood?.note ?? "");
    setIsNoteOpen(false);
    setIsExpanded(false);
  };

  const isFilledToday = Boolean(myLoveTank);
  const incomingThread =
    thread && thread.receiver_id === profile?.id ? thread : null;

  const renderIncomingThreadCard = () => {
    if (!incomingThread) return null;

    const currentVal = myLoveTank?.value ?? tankLevel;
    const maxBoost = Math.max(5, 100 - currentVal);
    const effectiveBoost = Math.min(boostAmount, maxBoost);
    const fillPercent =
      maxBoost > 5 ? ((effectiveBoost - 5) / (maxBoost - 5)) * 100 : 100;

    return (
      <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-accent/10 via-surface to-accent/5 border border-accent/25 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="font-medium text-appText-light truncate">
            <span>Balasan dari {partnerDisplayName}</span>
          </div>
          {incomingThread.status === "in_progress" && (
            <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Menunggu Aksi Selesai
            </span>
          )}
          {incomingThread.status === "completed" && (
            <span className="text-[10px] text-status-success font-bold bg-status-success/15 px-2 py-0.5 rounded-full border border-status-success/30">
              +{incomingThread.boost_amount}% Berhasil
            </span>
          )}
        </div>

        {/* Message bubble from partner */}
        <div className="p-2.5 rounded-xl bg-surface/90 border border-border/60 text-xs text-appText shadow-2xs">
          <p className="font-medium italic break-words text-appText">
            &ldquo;{incomingThread.reply_text}&rdquo;
          </p>
        </div>

        {/* Status: Open (Choose reaction emoji + optional text) */}
        {incomingThread.status === "open" && (
          <div className="space-y-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-5 gap-1.5">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  disabled={isReacting}
                  onClick={() =>
                    setSelectedReactionEmoji(
                      selectedReactionEmoji === emoji ? null : (emoji as ThreadReaction)
                    )
                  }
                  className={`py-2 sm:py-2.5 rounded-xl border active:scale-95 transition-all text-center shadow-2xs flex items-center justify-center group ${
                    selectedReactionEmoji === emoji
                      ? "border-accent bg-accent/10"
                      : "bg-surface border-border/80 hover:border-accent hover:bg-accent/10"
                  }`}
                >
                  <span className="text-xl sm:text-2xl transition-transform group-hover:scale-115">
                    {emoji}
                  </span>
                </button>
              ))}
            </div>

            <input
              type="text"
              value={reactionReplyText}
              onChange={(e) => setReactionReplyText(e.target.value)}
              placeholder="Tambah pesan (opsional)..."
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-1.5 text-xs text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
            />

            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={handleSendReaction}
              isLoading={isReacting}
              disabled={!selectedReactionEmoji && !reactionReplyText.trim()}
              className="w-full text-xs h-8"
            >
              Kirim
            </Button>
          </div>
        )}

        {/* Status: In Progress (Action ongoing, waiting for confirmation) */}
        {incomingThread.status === "in_progress" && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-appText-light bg-surface/80 p-2 rounded-xl border border-border/50">
              <span>Reaksi yang kamu kirim:</span>
              <span className="text-lg">{incomingThread.reaction}</span>
            </div>

            {!isBoostingOpen ? (
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsBoostingOpen(true);
                }}
                className="w-full text-xs gap-1.5 h-8 bg-accent hover:bg-accent/90 shadow-xs"
              >
                <BatteryCharging className="h-4 w-4" />
                <span>Aksi Sudah Selesai? Konfirmasi & Pulihkan Baterai</span>
              </Button>
            ) : (
              <div
                onClick={(e) => e.stopPropagation()}
                className="p-3 rounded-xl bg-surface border border-accent/30 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-appText">
                    Atur Pemulihan Baterai:
                  </span>
                  <span className="text-xs font-black font-mono text-accent bg-accent/10 px-2 py-0.5 rounded-md">
                    +{effectiveBoost}%
                  </span>
                </div>

                {/* Slider Track (Sama seperti slider isi Heart Battery) */}
                <div className="relative py-1">
                  <input
                    type="range"
                    min="1"
                    max={maxBoost}
                    step="1"
                    value={effectiveBoost}
                    onChange={(e) => setBoostAmount(Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #FF7B9C 0%, #FF7B9C ${fillPercent}%, rgba(210, 205, 225, 0.4) ${fillPercent}%, rgba(210, 205, 225, 0.4) 100%)`,
                    }}
                    className="w-full h-2.5 rounded-full cursor-pointer accent-accent transition-all"
                  />
                </div>

                {/* Live Preview */}
                <div className="text-[11px] text-appText-light flex items-center justify-between bg-surface-muted/60 p-2 rounded-lg font-medium">
                  <span>Saat ini: {currentVal}%</span>
                  <span>
                    Menjadi:{" "}
                    <strong className="text-accent font-mono text-xs">
                      {Math.min(100, currentVal + effectiveBoost)}%
                    </strong>
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="tertiary"
                    onClick={() => setIsBoostingOpen(false)}
                    className="text-xs h-7 flex-1"
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={handleConfirmBoost}
                    isLoading={isSavingBoost}
                    className="text-xs h-7 flex-1 bg-accent hover:bg-accent/90 shadow-2xs"
                  >
                    Simpan & Pulihkan
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Status: Completed */}
        {incomingThread.status === "completed" && (
          <div className="p-2 sm:p-2.5 rounded-xl bg-status-success/10 border border-status-success/20 text-xs flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-status-success font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Baterai pulih +{incomingThread.boost_amount}% berkat {partnerDisplayName}!
              </span>
            </div>
            <span className="text-lg">{incomingThread.reaction}</span>
          </div>
        )}

        {/* Status: Passed */}
        {incomingThread.status === "passed" && (
          <div className="p-2 rounded-xl bg-surface-muted/80 border border-border/60 text-[11px] text-appText-light flex items-center justify-between">
            <span>Tawaran dari {partnerDisplayName} dilewati</span>
            <span className="text-base">🙅</span>
          </div>
        )}
      </div>
    );
  };

  // 1. Collapsed Mode: Clean Minimalist Pill
  if (!isExpanded) {
    return (
      <div className="space-y-2">
        <div
          onClick={() => setIsExpanded(true)}
          className="cursor-pointer p-3 sm:p-3.5 rounded-2xl bg-surface border border-border/80 shadow-2xs hover:border-primary/50 transition-all group flex items-center justify-between gap-3 select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="shrink-0 transition-transform group-hover:scale-105">
              <HeartFillIcon
                level={isFilledToday ? (myLoveTank?.value ?? tankLevel) : tankLevel}
                size={36}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-appText truncate">
                  Heart Battery:{" "}
                  <span className="text-accent font-extrabold font-mono">
                    {isFilledToday ? `${myLoveTank?.value}%` : `${tankLevel}%`}
                  </span>
                </p>
              </div>

              {myMood?.note && (
                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-appText-light">
                  <span className="italic truncate max-w-[200px] sm:max-w-[280px]">
                    &ldquo;{myMood.note}&rdquo;
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 group-hover:bg-primary/20 text-primary text-xs font-medium transition-all shrink-0"
          >
            <span>{isFilledToday ? "Atur" : "Isi"}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {renderIncomingThreadCard()}
      </div>
    );
  }

  // 2. Expanded Mode: Focused Heart Battery Experience
  return (
    <div className="space-y-3">
      <Card className="border-border/80 bg-surface rounded-2xl shadow-2xs overflow-hidden">
        <CardContent className="p-4 sm:p-5 space-y-4">
          {/* Top Header: Title & Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HeartFillIcon
                level={isFilledToday ? (myLoveTank?.value ?? tankLevel) : tankLevel}
                size={20}
                className={tankLevel <= 39 ? "animate-pulse" : ""}
              />
              <h3 className="text-sm font-bold text-appText truncate">
                Heart Battery Kamu
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCancel}
                className="p-1 rounded-full hover:bg-border/60 text-appText-light hover:text-appText transition-colors"
                title="Tutup"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Battery Level Display & Custom Slider */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-baseline">
              <span className="text-[11px] font-semibold text-appText-light uppercase tracking-wider">
                Tingkat Baterai
              </span>
              <div className="flex items-center gap-1 font-extrabold text-base sm:text-lg font-mono text-accent">
                <BatteryCharging className="h-4 w-4" />
                <span>{tankLevel}%</span>
              </div>
            </div>

            {/* Slider Track with Custom Fill (Tidak langsung simpan saat digeser) */}
            <div className="relative py-1">
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={tankLevel}
                onChange={(e) => setTankLevel(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #FF7B9C 0%, #FF7B9C ${tankLevel}%, rgba(210, 205, 225, 0.4) ${tankLevel}%, rgba(210, 205, 225, 0.4) 100%)`,
                }}
                className="w-full h-2.5 rounded-full cursor-pointer accent-accent transition-all"
              />
            </div>
          </div>

          {/* Note Input (Collapsible) */}
          <div className="pt-1 border-t border-border/50">
            {!isNoteOpen && !moodNote ? (
              <button
                type="button"
                onClick={() => setIsNoteOpen(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-appText-light hover:text-primary transition-colors py-0.5"
              >
                <Edit3 className="h-3 w-3" />
                <span>+ Tambah Pesan/Catatan (opsional)</span>
              </button>
            ) : (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px] text-appText-light font-medium">
                  <span className="flex items-center gap-1">
                    <Edit3 className="h-3 w-3" />
                    <span>Pesan untuk Pasangan (opsional)</span>
                  </span>
                  {moodNote && (
                    <button
                      type="button"
                      onClick={() => setMoodNote("")}
                      className="text-[10px] text-appText-light/70 hover:text-status-error transition-colors"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <Input
                  placeholder="Tulis pesan kecil untuk pasangan..."
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSave();
                    }
                  }}
                  className="text-xs py-1.5 h-8"
                  autoFocus={isNoteOpen}
                />
              </div>
            )}
          </div>

          {/* Bottom Footer: 7-Day History Toggle & Simpan */}
          <div className="pt-2 flex items-center justify-between border-t border-border/60 text-xs">
            <button
              type="button"
              onClick={() => setShowTrendChart(!showTrendChart)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-appText-light hover:text-primary transition-colors py-1"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{showTrendChart ? "Tutup Riwayat 7 Hari" : "Lihat Riwayat 7 Hari"}</span>
            </button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleSave}
              isLoading={isSaving}
              className="text-xs h-7 px-3.5 rounded-xl"
            >
              Simpan
            </Button>
          </div>
        </CardContent>
      </Card>

      {renderIncomingThreadCard()}

      {/* 7-Day History Chart */}
      {showTrendChart && (
        <div className="animate-in fade-in duration-200">
          <MoodTrendChart />
        </div>
      )}
    </div>
  );
};
