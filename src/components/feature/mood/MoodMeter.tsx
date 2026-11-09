"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { getTodayMoodAndLoveTank, saveMood, saveLoveTank } from "@/services/mood";
import { MOOD_LEVELS } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import { Heart, Smile, Edit3, ChevronDown, ChevronUp, TrendingUp, BatteryCharging } from "lucide-react";
import { MoodTrendChart } from "./MoodTrendChart";

const MOOD_TO_BATTERY: Record<number, number> = {
  5: 100,
  4: 80,
  3: 50,
  2: 30,
  1: 15,
};

export const MoodMeter: React.FC = () => {
  const { couple } = useAuth();
  const [myMood, setMyMood] = useState<MoodEntry | null>(null);
  const [myLoveTank, setMyLoveTank] = useState<LoveTankEntry | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [showTrendChart, setShowTrendChart] = useState(false);

  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [moodNote, setMoodNote] = useState<string>("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [tankLevel, setTankLevel] = useState<number>(80);
  const [isSavingMood, setIsSavingMood] = useState(false);

  const toast = useToast();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const data = await getTodayMoodAndLoveTank(couple.id);
      setMyMood(data.myMood);
      setMyLoveTank(data.myLoveTank);

      if (data.myMood) {
        setSelectedMood(data.myMood.value);
        if (data.myMood.note) {
          setMoodNote(data.myMood.note);
        }
      }
      if (data.myLoveTank) {
        setTankLevel(data.myLoveTank.value);
      }
    } catch (err) {
      console.error("Error loading mood data:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();

    if (!couple?.id || isMockMode()) return;

    const moodChannel = supabase
      .channel(`mood-meter-${couple.id}`)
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
      .subscribe();

    return () => {
      supabase.removeChannel(moodChannel);
    };
  }, [couple?.id, loadData, supabase]);

  const handleSaveMood = async (val: number, noteOverride?: string) => {
    if (!couple?.id) return;
    setSelectedMood(val);
    const autoBattery = MOOD_TO_BATTERY[val] || 50;
    setTankLevel(autoBattery);
    setIsSavingMood(true);
    try {
      const noteToSave = (noteOverride !== undefined ? noteOverride : moodNote).trim();
      const [savedMood, savedTank] = await Promise.all([
        saveMood(couple.id, val, noteToSave || undefined),
        saveLoveTank(couple.id, autoBattery),
      ]);
      setMyMood(savedMood);
      setMyLoveTank(savedTank);
      toast.success("Kondisi & Heart Battery diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan kondisi";
      toast.error(msg);
    } finally {
      setIsSavingMood(false);
    }
  };

  const handleSaveNote = async () => {
    if (!couple?.id) return;
    await handleSaveMood(selectedMood, moodNote);
    setIsNoteOpen(false);
  };

  const handleSaveTank = async () => {
    if (!couple?.id) return;
    try {
      const saved = await saveLoveTank(couple.id, tankLevel);
      setMyLoveTank(saved);
      toast.success("Heart Battery berhasil diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan Heart Battery";
      toast.error(msg);
    }
  };

  const myMoodConfig = MOOD_LEVELS.find((m) => m.value === (myMood?.value || selectedMood));

  // 1. Collapsed Mode: Clean & Minimalist Pill
  if (!isExpanded) {
    return (
      <div
        onClick={() => setIsExpanded(true)}
        className="cursor-pointer p-3 sm:p-3.5 rounded-2xl bg-surface border border-border/80 shadow-2xs hover:border-primary/50 transition-all group flex items-center justify-between gap-3 select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            {myMoodConfig && myMood ? (
              <span className="text-base">{myMoodConfig.emoji}</span>
            ) : (
              <Smile className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-appText truncate">
              {myMood ? (
                <span>
                  Kondisi Saya: <strong className="font-bold text-primary">{myMoodConfig?.label}</strong>
                </span>
              ) : (
                "Bagaimana perasaanmu hari ini?"
              )}
            </p>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-appText-light">
              <span className="flex items-center gap-1 font-medium text-accent">
                <Heart className="h-3 w-3 fill-accent text-accent" />
                Heart Battery: {myLoveTank ? `${myLoveTank.value}%` : `${tankLevel}%`}
              </span>
              {myMood?.note && (
                <>
                  <span>•</span>
                  <span className="italic truncate max-w-[120px] sm:max-w-[200px] text-appText/75">
                    &ldquo;{myMood.note}&rdquo;
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 group-hover:bg-primary/20 text-primary text-xs font-medium transition-all shrink-0"
        >
          <span>{myMood ? "Ubah" : "Isi"}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // 2. Expanded Mode: Full Clean Card
  return (
    <div className="space-y-3">
      <Card className="border-border/80 bg-surface rounded-2xl shadow-2xs">
        <CardContent className="p-3.5 sm:p-4 space-y-3.5">
          {/* Header: Title, Selected Mood Badge, and Collapse Button */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smile className="h-4 w-4 text-primary shrink-0" />
              <h3 className="text-sm font-semibold text-appText truncate">
                Kondisi Kamu Hari Ini
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                {myMoodConfig?.label}
              </span>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-full hover:bg-border/60 text-appText-light hover:text-appText transition-colors"
                title="Tutup form"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Big Clean Emoji Picker (No box borders) */}
          <div className="flex items-center justify-between px-1 py-0.5">
            {MOOD_LEVELS.map((lvl) => {
              const isSelected = selectedMood === lvl.value;
              return (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => handleSaveMood(lvl.value)}
                  disabled={isSavingMood}
                  className={`relative flex flex-col items-center justify-center p-2 rounded-2xl transition-all duration-200 active:scale-90 ${
                    isSelected
                      ? "bg-primary/15 scale-110 shadow-2xs"
                      : "hover:bg-surface/80 hover:scale-105 opacity-65 hover:opacity-100"
                  }`}
                  title={lvl.label}
                >
                  <span className="text-2xl sm:text-3xl select-none transition-transform">
                    {lvl.emoji}
                  </span>
                  {isSelected && (
                    <span className="absolute -bottom-1 h-1 w-3.5 bg-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Note Toggle & Inline Viewer / Editor */}
          <div className="pt-0.5">
            {!isNoteOpen ? (
              <div className="flex items-center justify-between text-xs gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsNoteOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-appText-light hover:text-primary transition-colors py-0.5 shrink-0"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>{moodNote ? "Ubah Catatan" : "+ Tambah Catatan"}</span>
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
                  placeholder="Tulis catatan kecil hari ini..."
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
                  isLoading={isSavingMood}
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

          {/* Heart Battery Slider with Auto-Save */}
          <div className="pt-2 border-t border-border/60 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-appText uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-accent fill-accent" />
                <span>Heart Battery</span>
              </span>
              <div className="flex items-center gap-1 font-bold text-accent text-xs">
                <BatteryCharging className="h-3.5 w-3.5" />
                <span>{tankLevel}%</span>
              </div>
            </div>

            {/* Slider Track with Custom Fill */}
            <div className="relative py-1">
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={tankLevel}
                onChange={(e) => setTankLevel(Number(e.target.value))}
                onPointerUp={handleSaveTank}
                onTouchEnd={handleSaveTank}
                style={{
                  background: `linear-gradient(to right, #FF7B9C 0%, #FF7B9C ${tankLevel}%, rgba(210, 205, 225, 0.4) ${tankLevel}%, rgba(210, 205, 225, 0.4) 100%)`
                }}
                className="w-full h-2 rounded-full cursor-pointer accent-accent"
              />
            </div>

            {/* Intuitive Battery Level Guide */}
            <div className="flex justify-between text-[10px] text-appText-light/90 px-0.5">
              <span>Butuh Perhatian (20%)</span>
              <span>Cukup Baik (60%)</span>
              <span>Penuh Kasih (100%)</span>
            </div>
          </div>

          {/* Bottom Action Footer: Trend Chart Toggle & Done Button */}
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

      {/* 7-Day Trend History (Clean Card) */}
      {showTrendChart && (
        <div className="animate-in fade-in duration-200">
          <MoodTrendChart />
        </div>
      )}
    </div>
  );
};
