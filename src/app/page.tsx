"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { HeroHighlights } from "@/components/feature/home/HeroHighlights";
import { MoodMeter } from "@/components/feature/mood/MoodMeter";
import { MoodTrendChart } from "@/components/feature/mood/MoodTrendChart";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getActiveHugRequest, acknowledgeHugRequest } from "@/services/hug";
import { getActiveSession } from "@/services/cooldown";
import { getTodayMoodAndLoveTank } from "@/services/mood";
import { HugRequest, CoolDownSession, MoodEntry, LoveTankEntry } from "@/types/database";
import { useToast } from "@/components/ui/Toast";
import {
  Heart,
  Image as ImageIcon,
  MessageSquareHeart,
  Compass,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  ArrowLeftRight,
} from "lucide-react";
import confetti from "canvas-confetti";
import { isMockMode } from "@/lib/mockData";

export default function HomePage() {
  const { profile, partner, couple, partnerDisplayName, switchRole } = useAuth();
  const [activeHug, setActiveHug] = useState<HugRequest | null>(null);
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodEntry | null>(null);
  const [partnerLoveTank, setPartnerLoveTank] = useState<LoveTankEntry | null>(null);
  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const [hug, sess, moodRes] = await Promise.all([
        getActiveHugRequest(couple.id),
        getActiveSession(couple.id),
        getTodayMoodAndLoveTank(couple.id),
      ]);
      setActiveHug(hug);
      setActiveSession(sess);
      setPartnerMood(moodRes.partnerMood);
      setPartnerLoveTank(moodRes.partnerLoveTank);
    } catch (err) {
      console.error("Error loading home data:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRespondHug = async () => {
    if (!activeHug) return;
    try {
      await acknowledgeHugRequest(activeHug.id);
      setActiveHug((prev) => (prev ? { ...prev, status: "acknowledged" } : null));
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
      });
      toast.success("Pelukan hangat telah dikirim balik ke pasangan!");
    } catch {
      toast.error("Gagal merespons pelukan.");
    }
  };

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 11
      ? "Selamat Pagi"
      : currentHour < 15
      ? "Selamat Siang"
      : currentHour < 19
      ? "Selamat Sore"
      : "Selamat Malam";

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Top Header — Clean & Minimalist */}
        <div className="flex items-center justify-between pb-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-appText">
              {greeting}, {profile?.username || "Sayang"}
            </h1>
          </div>

          {!partner && (
            <Link href="/pair">
              <Button size="sm" variant="primary" className="gap-1.5 text-xs">
                <span>Hubungkan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          )}

          {/* Slim Demo Mode Role Switcher Pill */}
          {typeof window !== "undefined" && isMockMode() && partner && (
            <button
              onClick={() => {
                switchRole?.();
                window.location.reload();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/30 hover:bg-secondary/50 text-primary text-xs font-medium border border-primary/20 transition-all active:scale-95"
              title="Klik untuk berganti akun simulasi"
            >
              <ArrowLeftRight className="h-3 w-3" />
              <span>Buka sebagai {partner.username}</span>
            </button>
          )}
        </div>

        {/* 1. Hero Highlights Carousel with Integrated Partner Status */}
        <HeroHighlights
          partnerMood={partnerMood}
          partnerLoveTank={partnerLoveTank}
        />

        {/* Urgent Hug Notification Banner if Partner sent a hug */}
        {activeHug && activeHug.requester_id !== profile?.id && activeHug.status === "pending" && (
          <div className="p-3.5 rounded-xl bg-accent/10 border border-accent/30 shadow-xs flex items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                <Heart className="h-4 w-4 fill-white" />
              </div>
              <div>
                <h4 className="font-semibold text-appText text-xs sm:text-sm">
                  {partnerDisplayName} butuh pelukan hangat
                </h4>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="hug"
                size="sm"
                onClick={handleRespondHug}
                className="gap-1 text-xs"
              >
                <Heart className="h-3 w-3 fill-white" />
                <span>Peluk Balik</span>
              </Button>
            </div>
          </div>
        )}

        {/* Active Cool-Down Session Banner */}
        {activeSession && (
          <div className="p-3.5 rounded-xl bg-status-info/10 border border-status-info/30 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-status-info/20 text-status-info flex items-center justify-center shrink-0">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-semibold text-appText text-xs sm:text-sm">
                  Sesi Cool-Down Sedang Aktif
                </h4>
              </div>
            </div>
            <Link href="/cool-down">
              <Button size="sm" variant="secondary" className="text-xs shrink-0">
                Masuk Ruang
              </Button>
            </Link>
          </div>
        )}

        {/* 2. Unified Mood & Love Tank Meter */}
        <section className="space-y-3">
          <MoodMeter />
          <MoodTrendChart />
        </section>

        {/* 3. Quick Access Minimalist Grid */}
        <section className="pt-1">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <Link href="/vault" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ImageIcon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-primary truncate">
                    Private Vault
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Galeri & Rahasia
                  </p>
                </div>
              </Card>
            </Link>

            <Link href="/capsule-bucket" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-accent/20 text-accent flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-accent truncate">
                    Impian & Kapsul
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Masa Depan
                  </p>
                </div>
              </Card>
            </Link>

            <Link href="/cool-down" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-status-info/10 text-status-info flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <MessageSquareHeart className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-status-info truncate">
                    Cool-Down
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Diskusi Tenang
                  </p>
                </div>
              </Card>
            </Link>

            <Link href="/date-wheel" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-secondary/40 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-primary truncate">
                    Roda Kencan
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Ide Berdua
                  </p>
                </div>
              </Card>
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
