"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { getActiveSession } from "@/services/cooldown";
import { CoolDownSession } from "@/types/database";
import {
  Compass,
  Sparkles,
  HeartHandshake,
  ChevronRight,
  BookHeart,
} from "lucide-react";

export default function FeaturesPage() {
  const { couple } = useAuth();
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(null);

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const sess = await getActiveSession(couple.id);
      setActiveSession(sess);
    } catch {
      // silent
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <AppShell>
      <div className="space-y-4 max-w-lg mx-auto pb-4">
        {/* Header - Simple & Clean */}
        <div className="flex items-center justify-between px-1">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-appText">Fitur Berdua</h1>
            <p className="text-xs text-appText-light">Ruang interaktif khusus kalian berdua</p>
          </div>
        </div>

        {/* Active Session Notification (only appears if active) */}
        {activeSession && (
          <Link href="/cool-down" className="block">
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-900 transition-all active:scale-[0.99]">
              <span className="flex items-center gap-2 font-semibold">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                Sesi Deep Talk sedang berlangsung
              </span>
              <ChevronRight className="h-4 w-4 text-amber-700" />
            </div>
          </Link>
        )}

        {/* 2x2 Feature Grid - Visual, Simple, Minimal Text */}
        <div className="grid grid-cols-2 gap-3">
          {/* 1. Deep Talk */}
          <Link href="/cool-down" className="group">
            <div className="h-full p-4 rounded-3xl bg-gradient-to-br from-sky-50/80 via-blue-50/30 to-surface border border-sky-200/70 hover:border-sky-300 hover:shadow-card transition-all active:scale-95 flex flex-col justify-between min-h-[140px]">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                {activeSession ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" title="Sesi aktif" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-sky-400/50 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all" />
                )}
              </div>
              <div className="mt-3">
                <h3 className="font-bold text-sm text-appText group-hover:text-sky-700 transition-colors">
                  Deep Talk
                </h3>
                <p className="text-[11px] text-appText-light mt-0.5">
                  Bicara hati ke hati &amp; solusi
                </p>
              </div>
            </div>
          </Link>

          {/* 2. Spin Wheel */}
          <Link href="/date-wheel" className="group">
            <div className="h-full p-4 rounded-3xl bg-gradient-to-br from-purple-50/80 via-indigo-50/30 to-surface border border-purple-200/70 hover:border-purple-300 hover:shadow-card transition-all active:scale-95 flex flex-col justify-between min-h-[140px]">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <Compass className="h-5 w-5" />
                </div>
                <ChevronRight className="h-4 w-4 text-purple-400/50 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-3">
                <h3 className="font-bold text-sm text-appText group-hover:text-purple-700 transition-colors">
                  Spin Wheel
                </h3>
                <p className="text-[11px] text-appText-light mt-0.5">
                  Putar ide pilihan
                </p>
              </div>
            </div>
          </Link>

          {/* 3. Wishlist */}
          <Link href="/capsule-bucket" className="group">
            <div className="h-full p-4 rounded-3xl bg-gradient-to-br from-pink-50/80 via-rose-50/30 to-surface border border-pink-200/70 hover:border-pink-300 hover:shadow-card transition-all active:scale-95 flex flex-col justify-between min-h-[140px]">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <Sparkles className="h-5 w-5" />
                </div>
                <ChevronRight className="h-4 w-4 text-pink-400/50 group-hover:text-pink-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-3">
                <h3 className="font-bold text-sm text-appText group-hover:text-pink-700 transition-colors">
                  Wishlist
                </h3>
                <p className="text-[11px] text-appText-light mt-0.5">
                  Impian &amp; rencana berdua
                </p>
              </div>
            </div>
          </Link>

          {/* 4. Catatan Kita */}
          <Link href="/notes" className="group">
            <div className="h-full p-4 rounded-3xl bg-gradient-to-br from-emerald-50/80 via-teal-50/30 to-surface border border-emerald-200/70 hover:border-emerald-300 hover:shadow-card transition-all active:scale-95 flex flex-col justify-between min-h-[140px]">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <BookHeart className="h-5 w-5" />
                </div>
                <ChevronRight className="h-4 w-4 text-emerald-400/50 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-3">
                <h3 className="font-bold text-sm text-appText group-hover:text-emerald-700 transition-colors">
                  Catatan Kita
                </h3>
                <p className="text-[11px] text-appText-light mt-0.5">
                  Preferensi, alergi, &amp; kebiasaan
                </p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
