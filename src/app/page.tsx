"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { MoodMeter } from "@/components/feature/mood/MoodMeter";
import { MoodTrendChart } from "@/components/feature/mood/MoodTrendChart";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getActiveHugRequest, acknowledgeHugRequest } from "@/services/hug";
import { getActiveSession } from "@/services/cooldown";
import { HugRequest, CoolDownSession } from "@/types/database";
import { useToast } from "@/components/ui/Toast";
import {
  Heart,
  Image as ImageIcon,
  MessageSquareHeart,
  Compass,
  Sparkles,
  ArrowRight,
  AlertCircle,
  ShieldAlert,
  ArrowLeftRight,
} from "lucide-react";
import confetti from "canvas-confetti";
import { isMockMode } from "@/lib/mockData";

export default function HomePage() {
  const { profile, partner, couple, partnerDisplayName, switchRole } = useAuth();
  const [activeHug, setActiveHug] = useState<HugRequest | null>(null);
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(null);
  const toast = useToast();

  useEffect(() => {
    if (!couple?.id) return;

    getActiveHugRequest(couple.id).then((req) => {
      setActiveHug(req);
    });

    getActiveSession(couple.id).then((sess) => {
      setActiveSession(sess);
    });
  }, [couple?.id]);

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

  // Determine time-based greeting in Indonesian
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
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-appText">
              {greeting}, {profile?.username || "Sayang"}
            </h1>
            <p className="text-sm text-appText-light mt-0.5">
              {partner
                ? `Ruang intim Anda bersama ${partnerDisplayName}.`
                : "Hubungkan dengan pasangan untuk mengaktifkan seluruh fitur bersama."}
            </p>
          </div>
          {!partner && (
            <Link href="/pair">
              <Button size="sm" variant="primary" className="gap-1.5 self-start">
                <span>Hubungkan Pasangan</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>

        {/* Demo Mode Interactive Role Switcher Banner */}
        {typeof window !== "undefined" && isMockMode() && (
          <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-secondary/30 via-primary/5 to-accent/10 border border-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4 text-accent" />
              </div>
              <div className="text-xs text-appText">
                <span className="font-semibold block sm:inline">Simulasi 2 Orang: </span>
                Sedang membuka sebagai <strong className="text-primary">{profile?.username}</strong>. Pasangan Anda adalah <strong className="text-accent">{partnerDisplayName}</strong>.
              </div>
            </div>
            <button
              onClick={() => {
                switchRole?.();
                window.location.reload();
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary-dark transition-all active:scale-95 shrink-0 flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Tukar Peran ke {partner?.username}</span>
            </button>
          </div>
        )}

        {/* Urgent Hug Notification Banner if Partner sent a hug */}
        {activeHug && activeHug.requester_id !== profile?.id && activeHug.status === "pending" && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-accent/20 via-pink-100 to-accent/30 border border-accent/40 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="h-10 w-10 rounded-full bg-accent text-white flex items-center justify-center shrink-0 shadow-md">
                <Heart className="h-5 w-5 fill-white" />
              </div>
              <div>
                <h4 className="font-semibold text-appText text-sm">
                  {partnerDisplayName} Mengirim Sinyal Butuh Pelukan!
                </h4>
                <p className="text-xs text-appText-light">
                  Berikan pelukan hangat sekarang atau kirimkan pesan kasih sayang.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="hug"
                size="sm"
                onClick={handleRespondHug}
                className="gap-1 text-xs"
              >
                <Heart className="h-3.5 w-3.5 fill-white" />
                <span>Peluk Balik</span>
              </Button>
              <Link href="/hug">
                <Button variant="secondary" size="sm" className="text-xs">
                  Buka Pelukan
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Active Cool-Down Session Banner */}
        {activeSession && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-status-info/20 text-status-info flex items-center justify-center shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-semibold text-appText text-sm">
                  Sesi Cool-Down Sedang Berlangsung
                </h4>
                <p className="text-xs text-appText-light">
                  {activeSession.initial_issue || "Ruang penyelesaian tenang sedang aktif."}
                </p>
              </div>
            </div>
            <Link href="/cool-down">
              <Button size="sm" variant="secondary" className="text-xs shrink-0">
                Masuk Ruang
              </Button>
            </Link>
          </div>
        )}

        {/* Unified Mood & Love Tank Meter */}
        <section className="space-y-4">
          <MoodMeter />
          <MoodTrendChart />
        </section>

        {/* Quick Access Feature Cards */}
        <section className="pt-2">
          <h2 className="text-sm font-semibold text-appText-light uppercase tracking-wider mb-3">
            Fitur Bersama
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Vault */}
            <Link href="/vault" className="group">
              <Card variant="interactive" className="h-full flex flex-col justify-between p-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-appText group-hover:text-primary transition-colors">
                    Private Vault
                  </h3>
                  <p className="text-xs text-appText-light mt-0.5">
                    Galeri foto & hidden vault
                  </p>
                </div>
              </Card>
            </Link>

            {/* Emergency Hug */}
            <Link href="/hug" className="group">
              <Card variant="interactive" className="h-full flex flex-col justify-between p-4">
                <div className="h-10 w-10 rounded-lg bg-accent/20 text-accent flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Heart className="h-5 w-5 fill-accent" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-appText group-hover:text-accent transition-colors">
                    Tombol Peluk
                  </h3>
                  <p className="text-xs text-appText-light mt-0.5">
                    Sinyal butuh kehangatan
                  </p>
                </div>
              </Card>
            </Link>

            {/* Cool-Down Room */}
            <Link href="/cool-down" className="group">
              <Card variant="interactive" className="h-full flex flex-col justify-between p-4">
                <div className="h-10 w-10 rounded-lg bg-status-info/10 text-status-info flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <MessageSquareHeart className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-appText group-hover:text-status-info transition-colors">
                    Cool-Down
                  </h3>
                  <p className="text-xs text-appText-light mt-0.5">
                    Diskusi tenang & rekonsiliasi
                  </p>
                </div>
              </Card>
            </Link>

            {/* Date Wheel & Bucket List */}
            <Link href="/date-wheel" className="group">
              <Card variant="interactive" className="h-full flex flex-col justify-between p-4">
                <div className="h-10 w-10 rounded-lg bg-secondary/40 text-primary flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-appText group-hover:text-primary transition-colors">
                    Roda Kencan
                  </h3>
                  <p className="text-xs text-appText-light mt-0.5">
                    Ide kencan acak berdua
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

