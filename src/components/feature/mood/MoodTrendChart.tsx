"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { getMoodHistory, getLoveTankHistory } from "@/services/mood";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { MOOD_LEVELS } from "@/lib/constants";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Heart, Calendar, TrendingUp } from "lucide-react";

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
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              Tren Suasana Hati & Love Tank (7 Hari Terakhir)
            </CardTitle>
          </div>
          <div className="flex items-center gap-3 text-xs text-appText-light">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
              {profile?.username || "Saya"}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
              {partner ? partnerDisplayName : "Pasangan"}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="py-8 text-center text-xs text-appText-light animate-pulse">
            Memuat tren riwayat...
          </div>
        ) : (
          <div className="space-y-4">
            {/* 7-day grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
              {last7Days.map((day) => (
                <div
                  key={day.dateStr}
                  className="p-1.5 rounded-lg bg-surface border border-border/80 flex flex-col items-center justify-between min-h-[110px]"
                >
                  <span className="text-[10px] font-medium text-appText-light uppercase">
                    {day.dayLabel}
                  </span>
                  <span className="text-xs font-semibold text-appText">
                    {day.dayNum}
                  </span>

                  {/* Mood Emojis */}
                  <div className="flex flex-col gap-0.5 my-1">
                    <span
                      title={`${profile?.username || "Saya"}: ${day.myMood?.label || "Belum ada"}`}
                      className="text-base select-none leading-none"
                    >
                      {day.myMood ? day.myMood.emoji : "—"}
                    </span>
                    <span
                      title={`${partner?.username || "Pasangan"}: ${day.partnerMood?.label || "Belum ada"}`}
                      className="text-base select-none leading-none opacity-80"
                    >
                      {day.partnerMood ? day.partnerMood.emoji : "—"}
                    </span>
                  </div>

                  {/* Love Tank mini bars */}
                  <div className="w-full flex items-end justify-center gap-1 h-8 pt-1 border-t border-border/40">
                    {/* User bar */}
                    <div
                      className="w-1.5 bg-primary rounded-t transition-all"
                      style={{ height: `${Math.max(4, (day.myTank || 0) * 0.28)}px` }}
                      title={`${profile?.username || "Saya"}: ${day.myTank ? `${day.myTank}%` : "0%"}`}
                    />
                    {/* Partner bar */}
                    <div
                      className="w-1.5 bg-accent rounded-t transition-all"
                      style={{
                        height: `${Math.max(4, (day.partnerTank || 0) * 0.28)}px`,
                      }}
                      title={`${partner?.username || "Pasangan"}: ${day.partnerTank ? `${day.partnerTank}%` : "0%"}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Summary Footer */}
            <div className="flex items-center justify-between text-[11px] text-appText-light pt-1 border-t border-border/60">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Catatan harian tersinkronisasi otomatis
              </span>
              <span className="flex items-center gap-1 font-medium text-primary">
                <Heart className="h-3 w-3 fill-primary" />
                Dirancang untuk kedekatan emosional
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
