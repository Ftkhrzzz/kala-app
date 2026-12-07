"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { sendHugRequest, getActiveHugRequest, acknowledgeHugRequest } from "@/services/hug";
import { notifyPartnerPush } from "@/services/push";
import { playSound } from "@/lib/sound";
import { HugRequest } from "@/types/database";
import { useToast } from "@/components/ui/Toast";
import { triggerHugHearts } from "@/lib/hugEffects";
import {
  Home,
  Image as ImageIcon,
  Heart,
  LayoutGrid,
  Settings,
} from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { couple, profile, partnerDisplayName } = useAuth();
  const [isSendingHug, setIsSendingHug] = useState(false);
  const [hugSentAnim, setHugSentAnim] = useState(false);
  const [pendingIncomingHug, setPendingIncomingHug] = useState<HugRequest | null>(null);
  const [isHugPulsing, setIsHugPulsing] = useState(false);
  const toast = useToast();

  const isHome = pathname === "/";
  const isVault = pathname.startsWith("/vault");
  const isFeatures =
    pathname.startsWith("/features") ||
    pathname.startsWith("/date-wheel") ||
    pathname.startsWith("/capsule-bucket") ||
    pathname.startsWith("/cool-down") ||
    pathname.startsWith("/notes") ||
    pathname.startsWith("/preferences");
  const isSettings = pathname.startsWith("/settings");

  const checkIncomingHug = useCallback(async () => {
    if (!couple?.id || !profile?.id) return;
    try {
      const active = await getActiveHugRequest(couple.id);
      if (active && active.requester_id !== profile.id && active.status === "pending") {
        setPendingIncomingHug(active);
        if (typeof window !== "undefined" && localStorage.getItem("kala_hug_remind_later") === "true") {
          setIsHugPulsing(true);
        }
      } else {
        setPendingIncomingHug(null);
        setIsHugPulsing(false);
        if (typeof window !== "undefined") {
          localStorage.removeItem("kala_hug_remind_later");
        }
      }
    } catch {
      // silent
    }
  }, [couple?.id, profile?.id]);

  useEffect(() => {
    checkIncomingHug();

    const handleRemindLater = () => {
      setIsHugPulsing(true);
      if (typeof window !== "undefined") {
        localStorage.setItem("kala_hug_remind_later", "true");
      }
      checkIncomingHug();
    };

    const handleResolved = () => {
      setIsHugPulsing(false);
      setPendingIncomingHug(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("kala_hug_remind_later");
      }
    };

    window.addEventListener("kala_hug_remind_later", handleRemindLater);
    window.addEventListener("kala_hug_resolved", handleResolved);
    window.addEventListener("kala_hug_updated", checkIncomingHug);
    return () => {
      window.removeEventListener("kala_hug_remind_later", handleRemindLater);
      window.removeEventListener("kala_hug_resolved", handleResolved);
      window.removeEventListener("kala_hug_updated", checkIncomingHug);
    };
  }, [checkIncomingHug]);

  const handleDirectHug = async () => {
    if (!couple?.id) {
      toast.error("Hubungkan dengan pasangan terlebih dahulu.");
      return;
    }

    setIsSendingHug(true);
    try {
      // If there's an incoming hug or pulsing reminder, prioritize hugging back
      if (pendingIncomingHug || isHugPulsing) {
        const hugId = pendingIncomingHug?.id;
        setHugSentAnim(true);
        setIsHugPulsing(false);
        setPendingIncomingHug(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("kala_hug_remind_later");
        }
        triggerHugHearts({ originY: 0.86, intensity: "reply" });
        if (typeof window !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
        playSound("hug");
        if (hugId) {
          await acknowledgeHugRequest(hugId);
        }
        const myName = profile?.username || "Pasanganmu";
        notifyPartnerPush({
          title: "Pelukan balik",
          body: `${myName} memelukmu balik`,
          url: "/",
          tag: "kala-hug",
        });
        toast.success(`Pelukan terkirim balik ke ${partnerDisplayName}.`);
        window.dispatchEvent(new CustomEvent("kala_hug_resolved"));
        setTimeout(() => setHugSentAnim(false), 1600);
        return;
      }

      // Normal one-click send hug: feedback langsung instan sebelum request selesai
      setHugSentAnim(true);
      triggerHugHearts({ originY: 0.86, intensity: "send" });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
      playSound("hug");
      await sendHugRequest(couple.id, profile?.id);
      const myName = profile?.username || "Pasanganmu";
      notifyPartnerPush({
        title: "Butuh pelukan",
        body: `${myName} butuh pelukan darimu`,
        url: "/",
        tag: "kala-hug",
      });
      toast.success(`Pelukan terkirim ke ${partnerDisplayName}.`);
      setTimeout(() => setHugSentAnim(false), 1600);
    } catch (err: unknown) {
      setHugSentAnim(false);
      const msg = err instanceof Error ? err.message : "Gagal mengirim pelukan";
      toast.error(msg);
    } finally {
      setIsSendingHug(false);
    }
  };

  return (
    <nav
      className="relative shrink-0 z-40 w-full border-t border-slate-200 dark:border-slate-700 shadow-card pb-safe transition-colors"
      style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
    >
      <div className="max-w-md mx-auto flex items-center justify-around px-3 py-1 relative">
        {/* 1. Beranda */}
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition-colors select-none",
            isHome ? "text-primary font-semibold" : "text-appText-light hover:text-appText"
          )}
        >
          <Home className="h-5 w-5 mb-0.5" />
          <span>Beranda</span>
        </Link>

        {/* 2. Kenangan (Vault) */}
        <Link
          href="/vault"
          className={cn(
            "flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition-colors select-none",
            isVault ? "text-primary font-semibold" : "text-appText-light hover:text-appText"
          )}
        >
          <ImageIcon className="h-5 w-5 mb-0.5" />
          <span>Kenangan</span>
        </Link>

        {/* 3. Center Elevated Direct Hug Button (Instant One-Click Send) */}
        <button
          type="button"
          onClick={handleDirectHug}
          disabled={isSendingHug}
          className="relative -mt-7 w-[50px] h-[50px] flex items-center justify-center select-none active:scale-95 transition-transform focus:outline-none z-20 shrink-0"
          title={isHugPulsing ? `Ketuk untuk peluk balik ${partnerDisplayName}` : "Sentuh untuk kirim pelukan hangat"}
          aria-label={isHugPulsing ? "Peluk Balik Pasangan" : "Kirim Pelukan"}
        >
          {/* Single clean pulsing border when reminding */}
          {isHugPulsing && (
            <span className="absolute -inset-1.5 rounded-full animate-hug-pulse pointer-events-none" />
          )}

          {/* Warm expanding ripples when hug is sent */}
          {hugSentAnim && (
            <>
              <span className="absolute inset-0 rounded-full border-2 border-rose-400/80 bg-rose-400/20 animate-hug-ripple pointer-events-none" />
              <span className="absolute inset-0 rounded-full border-2 border-pink-400/70 bg-pink-400/15 animate-hug-ripple-delayed pointer-events-none" />
            </>
          )}

          {/* Main Solid Floating Button with crisp surface cutout border */}
          <div
            className={cn(
              "relative z-10 w-full h-full rounded-full flex items-center justify-center border-[3px] shadow-lg transition-all duration-300",
              hugSentAnim
                ? "bg-gradient-to-tr from-accent to-pink-600 scale-105 shadow-accent/40"
                : isHugPulsing
                ? "bg-gradient-to-tr from-rose-500 via-pink-500 to-accent shadow-rose-500/40"
                : "bg-gradient-to-tr from-primary via-primary/95 to-accent shadow-primary/30 hover:scale-105"
            )}
            style={{ borderColor: "var(--color-surface-solid, #FFFFFF)" }}
          >
            <Heart
              className={cn(
                "w-[22px] h-[22px] fill-white text-white stroke-white stroke-[1.5] shrink-0 drop-shadow-xs",
                hugSentAnim && "animate-hug-heartbeat"
              )}
            />
          </div>
        </button>

        {/* 4. Fitur (Koleksi Fitur Berdua) */}
        <Link
          href="/features"
          className={cn(
            "flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition-colors select-none",
            isFeatures ? "text-primary font-semibold" : "text-appText-light hover:text-appText"
          )}
        >
          <LayoutGrid className="h-5 w-5 mb-0.5" />
          <span>Fitur</span>
        </Link>

        {/* 5. Pengaturan Profil */}
        <Link
          href="/settings"
          className={cn(
            "flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition-colors select-none",
            isSettings ? "text-primary font-semibold" : "text-appText-light hover:text-appText"
          )}
        >
          <Settings className="h-5 w-5 mb-0.5" />
          <span>Pengaturan</span>
        </Link>
      </div>
    </nav>
  );
};
