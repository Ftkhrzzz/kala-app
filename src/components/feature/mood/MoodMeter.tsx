"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { getTodayMoodAndLoveTank, saveMood, saveLoveTank } from "@/services/mood";
import { MOOD_LEVELS } from "@/lib/constants";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import { Heart, Smile, Sparkles } from "lucide-react";

export const MoodMeter: React.FC = () => {
  const { couple, partner, partnerDisplayName } = useAuth();
  const [myMood, setMyMood] = useState<MoodEntry | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodEntry | null>(null);
  const [myLoveTank, setMyLoveTank] = useState<LoveTankEntry | null>(null);
  const [partnerLoveTank, setPartnerLoveTank] = useState<LoveTankEntry | null>(null);

  const [selectedMood, setSelectedMood] = useState<number>(3);
  const [moodNote, setMoodNote] = useState<string>("");
  const [tankLevel, setTankLevel] = useState<number>(80);
  const [isSavingMood, setIsSavingMood] = useState(false);
  const [isSavingTank, setIsSavingTank] = useState(false);

  const toast = useToast();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const data = await getTodayMoodAndLoveTank(couple.id);
      setMyMood(data.myMood);
      setPartnerMood(data.partnerMood);
      setMyLoveTank(data.myLoveTank);
      setPartnerLoveTank(data.partnerLoveTank);

      if (data.myMood) setSelectedMood(data.myMood.value);
      if (data.myLoveTank) setTankLevel(data.myLoveTank.value);
    } catch (err) {
      console.error("Error loading mood data:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();

    if (!couple?.id || isMockMode()) return;

    // Realtime subscription for mood and love tank updates
    const channel = supabase
      .channel(`mood-couple-${couple.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "mood_entries",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadData()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "love_tank_entries",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [couple?.id, loadData, supabase]);

  const handleSaveMood = async (value: number) => {
    if (!couple?.id) return;
    setSelectedMood(value);
    setIsSavingMood(true);
    try {
      const res = await saveMood(couple.id, value, moodNote);
      setMyMood(res);
      toast.success("Suasana hati berhasil dibagikan!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan mood";
      toast.error(msg);
    } finally {
      setIsSavingMood(false);
    }
  };

  const handleSaveTank = async () => {
    if (!couple?.id) return;
    setIsSavingTank(true);
    try {
      const res = await saveLoveTank(couple.id, tankLevel);
      setMyLoveTank(res);
      toast.success("Tingkat Love Tank berhasil diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan Love Tank";
      toast.error(msg);
    } finally {
      setIsSavingTank(false);
    }
  };

  const partnerMoodConfig = MOOD_LEVELS.find((m) => m.value === partnerMood?.value);
  const myMoodConfig = MOOD_LEVELS.find((m) => m.value === (myMood?.value || selectedMood));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Partner Emotion Radar */}
      <Card className="relative overflow-hidden border-secondary/40 bg-gradient-to-br from-surface to-secondary/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">
                Kondisi {partner ? partnerDisplayName : "Pasangan"} Hari Ini
              </CardTitle>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/40 text-primary font-medium">
              Real-time
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Partner Mood */}
          <div className="p-3.5 rounded-lg bg-surface/80 border border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-appText-light font-medium uppercase tracking-wider">
                Suasana Hati
              </p>
              <p className="text-base font-semibold text-appText mt-0.5">
                {partnerMoodConfig ? partnerMoodConfig.label : "Belum mengisi hari ini"}
              </p>
              {partnerMood?.note && (
                <p className="text-xs text-appText-light italic mt-1">
                  &ldquo;{partnerMood.note}&rdquo;
                </p>
              )}
            </div>
            <span className="text-3xl select-none">
              {partnerMoodConfig ? partnerMoodConfig.emoji : "⏳"}
            </span>
          </div>

          {/* Partner Love Tank */}
          <div className="p-3.5 rounded-lg bg-surface/80 border border-border">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-appText-light font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-accent fill-accent" /> Love Tank
              </span>
              <span className="text-sm font-bold text-primary">
                {partnerLoveTank ? `${partnerLoveTank.value}%` : "—"}
              </span>
            </div>
            <div className="w-full h-3 bg-secondary/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent to-primary transition-all duration-500 rounded-full"
                style={{ width: `${partnerLoveTank ? partnerLoveTank.value : 0}%` }}
              />
            </div>
            <p className="text-[11px] text-appText-light mt-1.5">
              {partnerLoveTank
                ? partnerLoveTank.value < 40
                  ? "Pasangan Anda membutuhkan perhatian dan pelukan ekstra hari ini."
                  : partnerLoveTank.value >= 80
                  ? "Love tank pasangan penuh dan bersemangat!"
                  : "Kondisi tangki cinta stabil."
                : "Belum ada pembaruan Love Tank dari pasangan."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* My Mood & Love Tank Updater */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Smile className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Ekspresikan Perasaan Anda</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mood Selector Buttons */}
          <div>
            <label className="text-xs text-appText-light font-medium uppercase tracking-wider block mb-2">
              Pilih Mood ({myMoodConfig?.label})
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {MOOD_LEVELS.map((lvl) => {
                const isSelected = selectedMood === lvl.value;
                return (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => handleSaveMood(lvl.value)}
                    disabled={isSavingMood}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 scale-105 shadow-xs"
                        : "border-border hover:bg-secondary/20"
                    }`}
                    title={lvl.description}
                  >
                    <span className="text-2xl mb-1">{lvl.emoji}</span>
                    <span className="text-[10px] text-center font-medium leading-tight text-appText">
                      {lvl.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Mood Note */}
          <div className="pt-1">
            <Input
              placeholder="Ada cerita atau catatan singkat? (opsional)"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              className="text-xs py-1.5"
            />
          </div>

          {/* Love Tank Slider */}
          <div className="pt-2 border-t border-border/70">
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs text-appText-light font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-accent" /> Love Tank Anda
              </label>
              <span className="text-sm font-bold text-primary">{tankLevel}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="100"
              step="5"
              value={tankLevel}
              onChange={(e) => setTankLevel(Number(e.target.value))}
              onPointerUp={handleSaveTank}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between items-center mt-2">
              <span className="text-[11px] text-appText-light">
                {tankLevel < 40 ? "Butuh perhatian lebih" : tankLevel >= 80 ? "Penuh cinta & bahagia" : "Cukup terisi"}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveTank}
                isLoading={isSavingTank}
                className="text-xs h-7 px-3"
              >
                Simpan Tank
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

