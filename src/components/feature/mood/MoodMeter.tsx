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

  const handleSaveMood = async (val: number) => {
    if (!couple?.id) return;
    setSelectedMood(val);
    setIsSavingMood(true);
    try {
      const saved = await saveMood(couple.id, val, moodNote.trim() || undefined);
      setMyMood(saved);
      toast.success("Suasana hati hari ini disimpan!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan suasana hati";
      toast.error(msg);
    } finally {
      setIsSavingMood(false);
    }
  };

  const handleSaveTank = async () => {
    if (!couple?.id) return;
    setIsSavingTank(true);
    try {
      const saved = await saveLoveTank(couple.id, tankLevel);
      setMyLoveTank(saved);
      toast.success("Tingkat Love Tank disimpan!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan love tank";
      toast.error(msg);
    } finally {
      setIsSavingTank(false);
    }
  };

  const partnerMoodConfig = MOOD_LEVELS.find((m) => m.value === partnerMood?.value);
  const myMoodConfig = MOOD_LEVELS.find((m) => m.value === (myMood?.value || selectedMood));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* Partner Emotion Radar — Clean iOS Card */}
      <Card className="border-border/80 bg-surface">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold">
                Kondisi {partner ? partnerDisplayName : "Pasangan"}
              </CardTitle>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/30 text-primary font-medium">
              Real-time
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Partner Mood */}
          <div className="p-3 rounded-xl bg-surface border border-border/70 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-appText-light font-medium uppercase tracking-wider">
                Suasana Hati
              </p>
              <p className="text-sm font-semibold text-appText mt-0.5">
                {partnerMoodConfig ? partnerMoodConfig.label : "Belum mengisi hari ini"}
              </p>
              {partnerMood?.note && (
                <p className="text-xs text-appText-light italic mt-0.5">
                  &ldquo;{partnerMood.note}&rdquo;
                </p>
              )}
            </div>
            <span className="text-2xl select-none">
              {partnerMoodConfig ? partnerMoodConfig.emoji : "⏳"}
            </span>
          </div>

          {/* Partner Love Tank */}
          <div className="p-3 rounded-xl bg-surface border border-border/70">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[11px] text-appText-light font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="h-3 w-3 text-accent fill-accent" /> Love Tank
              </span>
              <span className="text-xs font-bold text-primary">
                {partnerLoveTank ? `${partnerLoveTank.value}%` : "—"}
              </span>
            </div>
            <div className="w-full h-2 bg-border/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-500 rounded-full"
                style={{ width: `${partnerLoveTank ? partnerLoveTank.value : 0}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* My Mood & Love Tank Updater — Clean iOS Card */}
      <Card className="border-border/80 bg-surface">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Smile className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Kondisi Anda Hari Ini ({myMoodConfig?.label})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Mood Selector Buttons */}
          <div className="grid grid-cols-5 gap-1.5">
            {MOOD_LEVELS.map((lvl) => {
              const isSelected = selectedMood === lvl.value;
              return (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => handleSaveMood(lvl.value)}
                  disabled={isSavingMood}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all ${
                    isSelected
                      ? "border-primary bg-primary/10 scale-102 font-semibold text-primary"
                      : "border-border/70 hover:bg-surface/80 text-appText"
                  }`}
                  title={lvl.description}
                >
                  <span className="text-xl mb-0.5">{lvl.emoji}</span>
                  <span className="text-[10px] text-center leading-tight">
                    {lvl.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Optional Mood Note */}
          <div>
            <Input
              placeholder="Catatan singkat hari ini... (opsional)"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              className="text-xs py-1.5"
            />
          </div>

          {/* Love Tank Slider */}
          <div className="pt-2 border-t border-border/60">
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] text-appText-light font-medium uppercase tracking-wider flex items-center gap-1">
                <Heart className="h-3 w-3 text-accent" /> Love Tank Anda
              </label>
              <span className="text-xs font-bold text-primary">{tankLevel}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="100"
              step="5"
              value={tankLevel}
              onChange={(e) => setTankLevel(Number(e.target.value))}
              onPointerUp={handleSaveTank}
              className="w-full accent-primary cursor-pointer h-1.5"
            />
            <div className="flex justify-end pt-1.5">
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
