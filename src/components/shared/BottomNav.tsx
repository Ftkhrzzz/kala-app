"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { sendHugRequest } from "@/services/hug";
import { useToast } from "@/components/ui/Toast";
import confetti from "canvas-confetti";
import {
  Home,
  Image as ImageIcon,
  Heart,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { couple, partnerDisplayName } = useAuth();
  const [isSendingHug, setIsSendingHug] = useState(false);
  const [hugSentAnim, setHugSentAnim] = useState(false);
  const toast = useToast();

  const isHome = pathname === "/";
  const isVault = pathname.startsWith("/vault");
  const isCoolDown = pathname.startsWith("/cool-down");
  const isActivities = pathname.startsWith("/date-wheel") || pathname.startsWith("/capsule-bucket");

  const handleDirectHug = async () => {
    if (!couple?.id) {
      toast.error("Hubungkan dengan pasangan terlebih dahulu.");
      return;
    }

    setIsSendingHug(true);
    try {
      await sendHugRequest(couple.id);
      setHugSentAnim(true);
      confetti({
        particleCount: 90,
        spread: 65,
        origin: { y: 0.8 },
        colors: ["#FF7B9C", "#6B46C1", "#E57373"],
      });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
      toast.success(`Pelukan hangat terkirim ke ponsel ${partnerDisplayName}!`);
      setTimeout(() => setHugSentAnim(false), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim pelukan";
      toast.error(msg);
    } finally {
      setIsSendingHug(false);
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border shadow-card pb-safe">
      <div className="max-w-md mx-auto flex items-center justify-around px-3 py-1 relative">
        {/* 1. Beranda */}
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[11px] font-medium transition-all select-none",
            isHome ? "text-primary font-bold scale-105" : "text-appText-light hover:text-appText"
          )}
        >
          <Home className={cn("h-5 w-5 mb-0.5", isHome && "stroke-[2.5px]")} />
          <span>Beranda</span>
          {isHome && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
        </Link>

        {/* 2. Kenangan (Vault) */}
        <Link
          href="/vault"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[11px] font-medium transition-all select-none",
            isVault ? "text-primary font-bold scale-105" : "text-appText-light hover:text-appText"
          )}
        >
          <ImageIcon className={cn("h-5 w-5 mb-0.5", isVault && "stroke-[2.5px]")} />
          <span>Kenangan</span>
          {isVault && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
        </Link>

        {/* 3. Center Elevated Direct Hug Button (Instant One-Click Send) */}
        <button
          type="button"
          onClick={handleDirectHug}
          disabled={isSendingHug}
          className="flex flex-col items-center -mt-5 group select-none active:scale-95 transition-transform"
          title="Sentuh untuk kirim pelukan langsung"
          aria-label="Kirim Pelukan Langsung"
        >
          <div
            className={cn(
              "h-13 w-13 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-105",
              hugSentAnim
                ? "bg-gradient-to-tr from-accent to-pink-600 text-white ring-4 ring-accent/30 scale-110 shadow-accent/50"
                : "bg-gradient-to-tr from-primary to-accent text-white shadow-primary/30"
            )}
          >
            <Heart
              className={cn(
                "h-6 w-6 fill-white",
                hugSentAnim ? "animate-ping" : "animate-pulse"
              )}
            />
          </div>
          <span className="text-[10px] font-bold mt-1 tracking-tight text-accent">
            {hugSentAnim ? "Terkirim!" : "Peluk"}
          </span>
        </button>

        {/* 4. Ruang Damai (Cool-Down) */}
        <Link
          href="/cool-down"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[11px] font-medium transition-all select-none",
            isCoolDown ? "text-primary font-bold scale-105" : "text-appText-light hover:text-appText"
          )}
        >
          <ShieldAlert className={cn("h-5 w-5 mb-0.5", isCoolDown && "stroke-[2.5px]")} />
          <span>Damai</span>
          {isCoolDown && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
        </Link>

        {/* 5. Aktivitas (Kencan & Impian) */}
        <Link
          href="/date-wheel"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[11px] font-medium transition-all select-none",
            isActivities ? "text-primary font-bold scale-105" : "text-appText-light hover:text-appText"
          )}
        >
          <Sparkles className={cn("h-5 w-5 mb-0.5", isActivities && "stroke-[2.5px]")} />
          <span>Aktivitas</span>
          {isActivities && <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />}
        </Link>
      </div>
    </nav>
  );
};
