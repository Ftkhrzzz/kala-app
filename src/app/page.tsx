"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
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
import { triggerHugHearts } from "@/lib/hugEffects";
import {
  getCached,
  setCached,
  homeCacheKey,
  moodCacheKey,
  HomeCacheData,
  MoodCacheData,
} from "@/lib/appCache";

export default function HomePage() {
  const { profile, partner, couple, partnerDisplayName } = useAuth();
  const initialHome = couple?.id ? getCached<HomeCacheData>(homeCacheKey(couple.id)) : undefined;
  const initialMood = couple?.id ? getCached<MoodCacheData>(moodCacheKey(couple.id)) : undefined;
  const [activeHug, setActiveHug] = useState<HugRequest | null>(initialHome?.activeHug ?? null);
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(initialHome?.activeSession ?? null);
  const [partnerMood, setPartnerMood] = useState<MoodEntry | null>(initialMood?.partnerMood ?? null);
  const [partnerLoveTank, setPartnerLoveTank] = useState<LoveTankEntry | null>(initialMood?.partnerLoveTank ?? null);
  const [invoices, setInvoices] = useState<PledgeInvoice[]>(initialHome?.invoices ?? []);
  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const [hug, sess, moodRes, invoiceList] = await Promise.all([
        getActiveHugRequest(couple.id),
        getActiveSession(couple.id),
        getTodayMoodAndLoveTank(couple.id, profile?.id),
        getPledgeInvoices(couple.id),
      ]);
      setActiveHug(hug);
      setActiveSession(sess);
      setPartnerMood(moodRes.partnerMood);
      setPartnerLoveTank(moodRes.partnerLoveTank);
      setInvoices(invoiceList);
      setCached<HomeCacheData>(homeCacheKey(couple.id), {
        activeHug: hug,
        activeSession: sess,
        invoices: invoiceList,
      });
      setCached<MoodCacheData>(moodCacheKey(couple.id), moodRes);
    } catch (err) {
      console.error("Error loading home data:", err);
    }
  }, [couple?.id, profile?.id]);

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
      if (couple?.id) {
        setCached<HomeCacheData>(homeCacheKey(couple.id), {
          activeHug: null,
          activeSession,
          invoices,
        });
      }
      playSound("hug");
      const myName = profile?.username || "Pasanganmu";
      notifyPartnerPush({
        title: "Pelukan balik",
        body: `${myName} memelukmu balik`,
        url: "/",
        tag: "kala-hug",
      });
      triggerHugHearts({ originY: 0.62, intensity: "reply" });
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
      if (couple?.id) {
        setCached<HomeCacheData>(homeCacheKey(couple.id), {
          activeHug: null,
          activeSession,
          invoices,
        });
      }
      playSound("hug");
      triggerHugHearts({ originY: 0.62, intensity: "reply" });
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
      <div className="space-y-4">
        {!partner && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-primary/10 border border-primary/20">
            <span className="text-xs font-medium text-primary truncate">Belum terhubung</span>
            <Link href="/pair" className="shrink-0">
              <Button size="sm" variant="primary" className="gap-1 text-xs h-7 px-3">
                <span>Hubungkan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* Unpaid Debt Banner */}
        {myUnpaidDebt > 0 && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-red-50 border border-red-300 shadow-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Receipt className="h-3.5 w-3.5" />
              </div>
              <span className="font-bold text-red-950 text-xs sm:text-sm truncate">
                Tagihan Rp {myUnpaidDebt.toLocaleString("id-ID")}
              </span>
            </div>
            <Link href="/cool-down?tab=pledges" className="shrink-0">
              <Button size="sm" variant="danger" className="text-xs h-7 px-3 font-bold">
                Bayar
              </Button>
            </Link>
          </div>
        )}

        {/* Partner Claimed Transfer Banner */}
        {partnerClaimedDebt > 0 && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-300 shadow-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Coins className="h-3.5 w-3.5" />
              </div>
              <span className="font-bold text-emerald-950 text-xs sm:text-sm truncate">
                {partnerDisplayName} bayar Rp {partnerClaimedDebt.toLocaleString("id-ID")}
              </span>
            </div>
            <Link href="/cool-down?tab=pledges" className="shrink-0">
              <Button size="sm" variant="primary" className="text-xs h-7 px-3 font-bold bg-emerald-600 hover:bg-emerald-700">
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
          <div className="px-3.5 py-2.5 rounded-2xl bg-status-info/10 border border-status-info/30 shadow-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-full bg-status-info/20 text-status-info flex items-center justify-center shrink-0">
                <ShieldAlert className="h-3.5 w-3.5" />
              </div>
              <span className="font-semibold text-appText text-xs sm:text-sm truncate">
                Deep Talk aktif
              </span>
            </div>
            <Link href="/cool-down" className="shrink-0">
              <Button size="sm" variant="secondary" className="text-xs h-7 px-3">
                Masuk
              </Button>
            </Link>
          </div>
        )}

        {/* 2. Unified Mood & Love Tank Meter (Collapsible Pill) */}
        <section>
          <MoodMeter />
        </section>

        {/* 3. Quick Access Minimalist Row (4 Fitur Berdua) */}
        <section className="pt-0.5">
          <div className="grid grid-cols-4 gap-2">
            {/* 1. Deep Talk */}
            <Link href="/cool-down" className="group">
              <Card variant="interactive" className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="h-9 w-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <HeartHandshake className="h-4.5 w-4.5" />
                </div>
                <span className="font-semibold text-[11px] text-appText group-hover:text-sky-600 truncate w-full">
                  Deep Talk
                </span>
              </Card>
            </Link>

            {/* 2. Spin Wheel */}
            <Link href="/date-wheel" className="group">
              <Card variant="interactive" className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="h-9 w-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <span className="font-semibold text-[11px] text-appText group-hover:text-purple-600 truncate w-full">
                  Spin Wheel
                </span>
              </Card>
            </Link>

            {/* 3. Wishlist */}
            <Link href="/capsule-bucket" className="group">
              <Card variant="interactive" className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="h-9 w-9 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <span className="font-semibold text-[11px] text-appText group-hover:text-pink-600 truncate w-full">
                  Wishlist
                </span>
              </Card>
            </Link>

            {/* 4. Catatan */}
            <Link href="/notes" className="group">
              <Card variant="interactive" className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center">
                <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <BookHeart className="h-4.5 w-4.5" />
                </div>
                <span className="font-semibold text-[11px] text-appText group-hover:text-emerald-600 truncate w-full">
                  Catatan
                </span>
              </Card>
            </Link>
          </div>
        </section>
      </div>
  );
}
