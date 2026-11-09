"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { getTodayMoodAndLoveTank, saveMood, saveLoveTank } from "@/services/mood";
import { getHeartBatteryStatus } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import { Heart, Edit3, ChevronDown, ChevronUp, TrendingUp, BatteryCharging, Zap } from "lucide-react";
import { MoodTrendChart } from "./MoodTrendChart";

const QUICK_PRESETS = [
  { level: 25, label: "25% Lemah" },
  { level: 50, label: "50% Cukup" },
  { level: 75, label: "75% Nyaman" },
  { level: 100, label: "100% Penuh" },
];

export const MoodMeter: React.FC = () => {
  const { couple } = useAuth();
  const [myMood, setMyMood] = useState<MoodEntry | null>(null);
  const [myLoveTank, setMyLoveTank] = useState<LoveTankEntry | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [showTrendChart, setShowTrendChart] = useState(false);

  const [tankLevel, setTankLevel] = useState<number>(85);
  const [moodNote, setMoodNote] = useState<string>("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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

  const handleSaveBattery = async (newLevel: number, noteOverride?: string) => {
    if (!couple?.id) return;
    setTankLevel(newLevel);
    setIsSaving(true);
    const status = getHeartBatteryStatus(newLevel);
    const noteToSave = (noteOverride !== undefined ? noteOverride : moodNote).trim();

    try {
      const [savedTank, savedMood] = await Promise.all([
        saveLoveTank(couple.id, newLevel),
        saveMood(couple.id, status.moodValue, noteToSave || undefined),
      ]);
      setMyLoveTank(savedTank);
      setMyMood(savedMood);
      toast.success("Heart Battery berhasil disimpan!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan Heart Battery";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNote = async () => {
    if (!couple?.id) return;
    await handleSaveBattery(tankLevel, moodNote);
    setIsNoteOpen(false);
  };

  const currentStatus = getHeartBatteryStatus(tankLevel);
  const isFilledToday = Boolean(myLoveTank);

  // 1. Collapsed Mode: Clean Minimalist Pill
  if (!isExpanded) {
    return (
      <div
        onClick={() => setIsExpanded(true)}
        className="cursor-pointer p-3 sm:p-3.5 rounded-2xl bg-surface border border-border/80 shadow-2xs hover:border-primary/50 transition-all group flex items-center justify-between gap-3 select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-9 w-9 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
            style={{ backgroundColor: `${currentStatus.color}20` }}
          >
            <span className="text-base select-none leading-none">
              {currentStatus.emoji}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-appText truncate">
                Heart Battery:{" "}
                <span style={{ color: currentStatus.color }}>
                  {isFilledToday ? `${myLoveTank?.value}%` : `${tankLevel}%`}
                </span>
              </p>
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: `${currentStatus.color}15`,
                  color: currentStatus.color,
                }}
              >
                {currentStatus.label}
              </span>
            </div>

            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-appText-light">
              <span className="italic truncate max-w-[200px] sm:max-w-[280px]">
                {myMood?.note ? `“${myMood.note}”` : currentStatus.message}
              </span>
            </div>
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
    );
  }

  // 2. Expanded Mode: Focused Heart Battery Experience
  return (
    <div className="space-y-3">
      <Card className="border-border/80 bg-surface rounded-2xl shadow-2xs overflow-hidden">
        <CardContent className="p-4 sm:p-5 space-y-4">
          {/* Top Header: Title, Emoji Status & Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Heart
                className={`h-4 w-4 fill-current transition-colors ${
                  tankLevel <= 39 ? "animate-pulse" : ""
                }`}
                style={{ color: currentStatus.color }}
              />
              <h3 className="text-sm font-bold text-appText truncate">
                Heart Battery Kamu
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs"
                style={{
                  backgroundColor: `${currentStatus.color}18`,
                  color: currentStatus.color,
                }}
              >
                <span>{currentStatus.emoji}</span>
                <span>{currentStatus.label}</span>
              </span>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-full hover:bg-border/60 text-appText-light hover:text-appText transition-colors"
                title="Tutup"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Battery Level Display & Custom Gradient Slider */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-baseline">
              <span className="text-[11px] font-semibold text-appText-light uppercase tracking-wider">
                Tingkat Baterai
              </span>
              <div
                className="flex items-center gap-1 font-extrabold text-base sm:text-lg font-mono transition-colors"
                style={{ color: currentStatus.color }}
              >
                <BatteryCharging className="h-4 w-4" />
                <span>{tankLevel}%</span>
              </div>
            </div>

            {/* Slider Track with Custom Dynamic Color Fill */}
            <div className="relative py-1">
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={tankLevel}
                onChange={(e) => setTankLevel(Number(e.target.value))}
                onPointerUp={() => handleSaveBattery(tankLevel)}
                onTouchEnd={() => handleSaveBattery(tankLevel)}
                style={{
                  background: `linear-gradient(to right, ${currentStatus.color} 0%, ${currentStatus.color} ${tankLevel}%, rgba(210, 205, 225, 0.4) ${tankLevel}%, rgba(210, 205, 225, 0.4) 100%)`,
                }}
                className="w-full h-2.5 rounded-full cursor-pointer accent-accent transition-all"
              />
            </div>

            {/* Quick 1-Tap Preset Buttons */}
            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.level}
                  type="button"
                  onClick={() => handleSaveBattery(preset.level)}
                  disabled={isSaving}
                  className={`py-1.5 px-1 rounded-xl text-[11px] font-medium border transition-all ${
                    tankLevel === preset.level
                      ? "border-primary/50 bg-primary/10 text-primary font-bold shadow-2xs scale-102"
                      : "border-border/60 hover:bg-surface/80 text-appText-light"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Emotional Message Box */}
          <div
            className="p-3 rounded-xl border transition-all flex items-start gap-2.5"
            style={{
              backgroundColor: `${currentStatus.color}08`,
              borderColor: `${currentStatus.color}30`,
            }}
          >
            <Zap
              className="h-4 w-4 shrink-0 mt-0.5"
              style={{ color: currentStatus.color }}
            />
            <p className="text-xs italic font-medium leading-relaxed text-appText/90">
              {currentStatus.message}
            </p>
          </div>

          {/* Note Input (Collapsible) */}
          <div className="pt-1 border-t border-border/50">
            {!isNoteOpen ? (
              <div className="flex items-center justify-between text-xs gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsNoteOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-appText-light hover:text-primary transition-colors py-0.5 shrink-0"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>{moodNote ? "Ubah Catatan" : "+ Tambah Pesan/Catatan"}</span>
                </button>

                {moodNote && (
                  <p className="text-[11px] text-appText/80 italic truncate text-right">
                    &ldquo;{moodNote}&rdquo;
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-1">
                <Input
                  placeholder="Tulis pesan kecil untuk pasangan..."
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSaveNote();
                    }
                  }}
                  className="text-xs py-1.5 h-8 flex-1"
                  autoFocus
                />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleSaveNote}
                  isLoading={isSaving}
                  className="text-xs h-8 px-3 shrink-0"
                >
                  Simpan
                </Button>
                <Button
                  size="sm"
                  variant="tertiary"
                  onClick={() => setIsNoteOpen(false)}
                  className="text-xs h-8 px-2 shrink-0 text-appText-light"
                >
                  Batal
                </Button>
              </div>
            )}
          </div>

          {/* Bottom Footer: 7-Day History Toggle & Done */}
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
              onClick={() => setIsExpanded(false)}
              className="text-xs h-7 px-3.5"
            >
              Selesai
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 7-Day History Chart */}
      {showTrendChart && (
        <div className="animate-in fade-in duration-200">
          <MoodTrendChart />
        </div>
      )}
    </div>
  );
};
