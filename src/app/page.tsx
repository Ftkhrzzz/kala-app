"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { HeroHighlights } from "@/components/feature/home/HeroHighlights";
import { MoodMeter } from "@/components/feature/mood/MoodMeter";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getActiveHugRequest, acknowledgeHugRequest, completeHugRequest } from "@/services/hug";
import { notifyPartnerPush } from "@/services/push";
import { playSound } from "@/lib/sound";
import { getActiveSession } from "@/services/cooldown";
import { getTodayMoodAndLoveTank } from "@/services/mood";
import { getPledgeInvoices } from "@/services/pledges";
import { HugRequest, CoolDownSession, MoodEntry, LoveTankEntry, PledgeInvoice } from "@/types/database";
import { useToast } from "@/components/ui/Toast";
import { UrgentHugNotice } from "@/components/feature/hug/UrgentHugModal";
import { HugReceivedModal } from "@/components/feature/hug/HugReceivedModal";
import {
  Heart,
  HeartHandshake,
  Compass,
  Sparkles,
  BookHeart,
  ArrowRight,
  ShieldAlert,
  Receipt,
  Coins,
} from "lucide-react";
import confetti from "canvas-confetti";

export default function HomePage() {
  const { profile, partner, couple, partnerDisplayName } = useAuth();
  const [activeHug, setActiveHug] = useState<HugRequest | null>(null);
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodEntry | null>(null);
  const [partnerLoveTank, setPartnerLoveTank] = useState<LoveTankEntry | null>(null);
  const [invoices, setInvoices] = useState<PledgeInvoice[]>([]);
  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const [hug, sess, moodRes, invoiceList] = await Promise.all([
        getActiveHugRequest(couple.id),
        getActiveSession(couple.id),
        getTodayMoodAndLoveTank(couple.id),
        getPledgeInvoices(couple.id),
      ]);
      setActiveHug(hug);
      setActiveSession(sess);
      setPartnerMood(moodRes.partnerMood);
      setPartnerLoveTank(moodRes.partnerLoveTank);
      setInvoices(invoiceList);
    } catch (err) {
      console.error("Error loading home data:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();

    const handleRefresh = () => {
      loadData();
    };

    const handleHugResolved = () => {
      setActiveHug(null);
      loadData();
    };

    window.addEventListener("kala_thread_updated", handleRefresh);
    window.addEventListener("kala_hug_updated", handleRefresh);
    window.addEventListener("kala_cooldown_updated", handleRefresh);
    window.addEventListener("kala_hug_resolved", handleHugResolved);

    return () => {
      window.removeEventListener("kala_thread_updated", handleRefresh);
      window.removeEventListener("kala_hug_updated", handleRefresh);
      window.removeEventListener("kala_cooldown_updated", handleRefresh);
      window.removeEventListener("kala_hug_resolved", handleHugResolved);
    };
  }, [loadData]);

  const handleRespondHug = async () => {
    if (!activeHug) return;
    try {
      await acknowledgeHugRequest(activeHug.id);
      setActiveHug(null);
      playSound("hug");
      const myName = profile?.username || "Pasanganmu";
      notifyPartnerPush({
        title: "Pelukan balik",
        body: `${myName} memelukmu balik`,
        url: "/",
        tag: "kala-hug",
      });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#FF7B9C", "#E11D48", "#6B46C1", "#10B981"],
      });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
      toast.success(`Pelukan terkirim balik ke ${partnerDisplayName}.`);
      window.dispatchEvent(new CustomEvent("kala_hug_resolved"));
    } catch {
      toast.error("Gagal merespons pelukan.");
    }
  };

  const handleCompleteHug = async () => {
    if (!activeHug) return;
    try {
      await completeHugRequest(activeHug.id);
      setActiveHug(null);
      playSound("hug");
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#FF7B9C", "#E11D48", "#EC4899", "#8B5CF6"],
      });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
      toast.success(`Pelukan dari ${partnerDisplayName} selesai.`);
      window.dispatchEvent(new CustomEvent("kala_hug_resolved"));
    } catch {
      toast.error("Gagal menyelesaikan sesi pelukan.");
    }
  };

  const myUnpaidInvoices = invoices.filter((i) => i.target_user_id === profile?.id && i.status !== "paid");
  const myUnpaidDebt = myUnpaidInvoices.reduce(
    (sum, i) => sum + Math.max(0, i.amount - (i.paid_amount || 0)),
    0
  );

  const partnerClaimedInvoices = invoices.filter(
    (i) => i.issuer_id === profile?.id && i.status === "claimed"
  );
  const partnerClaimedDebt = partnerClaimedInvoices.reduce(
    (sum, i) => sum + Math.max(0, i.amount - (i.paid_amount || 0)),
    0
  );

  return (
    <AppShell>
      <div className="space-y-4">
        {!partner && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-primary/10 border border-primary/20">
            <span className="text-xs font-medium text-primary">Belum terhubung dengan pasangan</span>
            <Link href="/pair" className="shrink-0">
              <Button size="sm" variant="primary" className="gap-1.5 text-xs h-7 px-3">
                <span>Hubungkan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* Unpaid Debt Banner */}
        {myUnpaidDebt > 0 && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Receipt className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-red-950 text-xs sm:text-sm leading-snug">
                  Tagihan Denda: Rp {myUnpaidDebt.toLocaleString("id-ID")}
                </h4>
                <p className="text-[11px] text-red-700">Denda pelanggaran janji belum dibayar</p>
              </div>
            </div>
            <Link href="/cool-down?tab=pledges" className="sm:shrink-0">
              <Button size="sm" variant="danger" className="w-full sm:w-auto text-xs h-8 font-bold">
                Cek &amp; Bayar
              </Button>
            </Link>
          </div>
        )}

        {/* Partner Claimed Transfer Banner */}
        {partnerClaimedDebt > 0 && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Coins className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-emerald-950 text-xs sm:text-sm leading-snug">
                  {partnerDisplayName} Klaim Transfer Denda
                </h4>
                <p className="text-[11px] text-emerald-700">Rp {partnerClaimedDebt.toLocaleString("id-ID")} menunggu konfirmasi</p>
              </div>
            </div>
            <Link href="/cool-down?tab=pledges" className="sm:shrink-0">
              <Button size="sm" variant="primary" className="w-full sm:w-auto text-xs h-8 font-bold bg-emerald-600 hover:bg-emerald-700">
                Konfirmasi
              </Button>
            </Link>
          </div>
        )}

        {/* 1. Hero Highlights Carousel with Integrated Partner Status */}
        <HeroHighlights
          partnerMood={partnerMood}
          partnerLoveTank={partnerLoveTank}
        />

        {/* Urgent Hug Notice (Modal Pop-Up Lembut & Sticky Reminder) */}
        {activeHug && activeHug.requester_id !== profile?.id && activeHug.status === "pending" && (
          <UrgentHugNotice
            partnerName={partnerDisplayName}
            partnerAvatarUrl={partner?.avatar_url}
            onRespondHug={handleRespondHug}
          />
        )}

        {/* Celebration Modal: Partner Hugged Back */}
        {activeHug && activeHug.requester_id === profile?.id && activeHug.status === "acknowledged" && (
          <HugReceivedModal
            isOpen={true}
            partnerName={partnerDisplayName}
            partnerAvatarUrl={partner?.avatar_url}
            onComplete={handleCompleteHug}
          />
        )}

        {/* Active Cool-Down Session Banner */}
        {activeSession && (
          <div className="p-3.5 rounded-xl bg-status-info/10 border border-status-info/30 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-full bg-status-info/20 text-status-info flex items-center justify-center shrink-0">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-appText text-xs sm:text-sm leading-snug">
                  Sesi Deep Talk Sedang Aktif
                </h4>
              </div>
            </div>
            <Link href="/cool-down" className="shrink-0">
              <Button size="sm" variant="secondary" className="text-xs shrink-0">
                Masuk Sesi
              </Button>
            </Link>
          </div>
        )}

        {/* 2. Unified Mood & Love Tank Meter (Collapsible Pill) */}
        <section>
          <MoodMeter />
        </section>

        {/* 3. Quick Access Minimalist Grid (4 Fitur Berdua) */}
        <section className="pt-1">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* 1. Deep Talk */}
            <Link href="/cool-down" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <HeartHandshake className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-sky-600 truncate">
                    Deep Talk
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Hati ke Hati
                  </p>
                </div>
              </Card>
            </Link>

            {/* 2. Spin Wheel */}
            <Link href="/date-wheel" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-purple-600 truncate">
                    Spin Wheel
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Ide Berdua
                  </p>
                </div>
              </Card>
            </Link>

            {/* 3. Wishlist */}
            <Link href="/capsule-bucket" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-pink-600 truncate">
                    Wishlist
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Impian Berdua
                  </p>
                </div>
              </Card>
            </Link>

            {/* 4. Catatan Kita */}
            <Link href="/notes" className="group">
              <Card variant="interactive" className="p-3.5 rounded-xl flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <BookHeart className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs text-appText group-hover:text-emerald-600 truncate">
                    Catatan Kita
                  </h3>
                  <p className="text-[11px] text-appText-light truncate">
                    Buku Saku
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
