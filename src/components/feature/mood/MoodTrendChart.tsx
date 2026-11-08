"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { getMoodHistory, getLoveTankHistory } from "@/services/mood";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { MOOD_LEVELS } from "@/lib/constants";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { TrendingUp } from "lucide-react";

export const MoodTrendChart: React.FC = () => {
  const { couple, profile, partner, partnerDisplayName } = useAuth();
  const [moodHistory, setMoodHistory] = useState<MoodEntry[]>([]);
  const [tankHistory, setTankHistory] = useState<LoveTankEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const coupleId = couple?.id;

  useEffect(() => {
    if (!coupleId) return;

    let isMounted = true;
    async function fetchTrends(activeCoupleId: string) {
      try {
        const [moods, tanks] = await Promise.all([
          getMoodHistory(activeCoupleId, 14),
          getLoveTankHistory(activeCoupleId, 14),
        ]);
        if (isMounted) {
          setMoodHistory(moods);
          setTankHistory(tanks);
        }
      } catch (err) {
        console.error("Failed to fetch history:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchTrends(coupleId);
    return () => {
      isMounted = false;
    };
  }, [coupleId]);

  // Group last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0];
    const dayLabel = d.toLocaleDateString("id-ID", { weekday: "short" });
    const dayNum = d.getDate();

    const myDayMood = moodHistory.find(
      (m) => m.user_id === profile?.id && m.created_at.startsWith(dateStr)
    );
    const partnerDayMood = moodHistory.find(
      (m) => m.user_id === partner?.id && m.created_at.startsWith(dateStr)
    );

    const myDayTank = tankHistory.find(
      (t) => t.user_id === profile?.id && t.created_at.startsWith(dateStr)
    );
    const partnerDayTank = tankHistory.find(
      (t) => t.user_id === partner?.id && t.created_at.startsWith(dateStr)
    );

    return {
      dateStr,
      dayLabel,
      dayNum,
      myMood: myDayMood ? MOOD_LEVELS.find((lvl) => lvl.value === myDayMood.value) : null,
      partnerMood: partnerDayMood
        ? MOOD_LEVELS.find((lvl) => lvl.value === partnerDayMood.value)
        : null,
      myTank: myDayTank ? myDayTank.value : null,
      partnerTank: partnerDayTank ? partnerDayTank.value : null,
    };
  });

  return (
    <Card className="border-border/80 bg-surface rounded-2xl shadow-2xs overflow-hidden">
      <CardHeader className="pb-2.5 pt-3.5 px-3.5 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <TrendingUp className="h-4 w-4 text-primary shrink-0" />
            <CardTitle className="text-xs sm:text-sm font-semibold truncate">
              Riwayat Perasaan 7 Hari
            </CardTitle>
          </div>
          {/* Legend */}
          <div className="flex items-center gap-2.5 text-[11px] text-appText-light shrink-0">
            <span className="flex items-center gap-1 font-medium">
              <span className="w-2 h-2 rounded-full bg-primary inline-block" />
              <span>Kamu</span>
            </span>
            <span className="flex items-center gap-1 font-medium">
              <span className="w-2 h-2 rounded-full bg-accent inline-block" />
              <span className="truncate max-w-[80px]">{partnerDisplayName}</span>
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-3.5 sm:px-4 pb-3.5 pt-0">
        {isLoading ? (
          <div className="py-6 text-center text-xs text-appText-light animate-pulse">
            Memuat riwayat...
          </div>
        ) : (
          <div className="space-y-2">
            {/* 7-day clean cards */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {last7Days.map((day, idx) => {
                const isToday = idx === 6;
                const hasData = Boolean(day.myMood || day.partnerMood || day.myTank || day.partnerTank);

                return (
                  <div
                    key={day.dateStr}
                    className={`p-1.5 rounded-xl flex flex-col items-center justify-between min-h-[92px] transition-all select-none ${
                      isToday
                        ? "bg-primary/10 border border-primary/50 shadow-2xs font-medium"
                        : hasData
                        ? "bg-surface border border-border/70"
                        : "bg-surface/50 border border-border/30 opacity-60"
                    }`}
                  >
                    {/* Day name & date */}
                    <div>
                      <span
                        className={`text-[9px] font-semibold uppercase block leading-tight ${
                          isToday ? "text-primary" : "text-appText-light"
                        }`}
                      >
                        {isToday ? "Kini" : day.dayLabel}
                      </span>
                      <span
                        className={`text-[11px] font-bold block mt-0.5 ${
                          isToday ? "text-primary" : "text-appText"
                        }`}
                      >
                        {day.dayNum}
                      </span>
                    </div>

                    {/* Emojis: You on top, Partner on bottom */}
                    <div className="my-1 flex flex-col items-center justify-center gap-0.5">
                      {hasData ? (
                        <>
                          <span
                            title={`Kamu: ${day.myMood?.label || "Belum ada"} (${day.myTank ? `${day.myTank}%` : "-"})`}
                            className="text-sm select-none leading-none"
                          >
                            {day.myMood ? day.myMood.emoji : "·"}
                          </span>
                          <span
                            title={`${partnerDisplayName}: ${day.partnerMood?.label || "Belum ada"} (${day.partnerTank ? `${day.partnerTank}%` : "-"})`}
                            className="text-sm select-none leading-none opacity-85"
                          >
                            {day.partnerMood ? day.partnerMood.emoji : "·"}
                          </span>
                        </>
                      ) : (
                        <span className="text-appText-light/50 text-xs py-1">·</span>
                      )}
                    </div>

                    {/* Average / My Battery indicator */}
                    <div className="w-full pt-1 border-t border-border/40 text-[9px] font-mono leading-none">
                      {day.myTank ? (
                        <span className="text-accent font-semibold">
                          {day.myTank}%
                        </span>
                      ) : (
                        <span className="text-appText-light/40">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtle Guide Hint */}
            <p className="text-[10px] text-appText-light text-center pt-1">
              Baris atas: Suasana hatimu • Baris bawah: Suasana hati pasangan
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
