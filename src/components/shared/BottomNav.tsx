"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Home,
  Image as ImageIcon,
  Heart,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isVault = pathname.startsWith("/vault");
  const isHug = pathname.startsWith("/hug");
  const isCoolDown = pathname.startsWith("/cool-down");
  const isActivities = pathname.startsWith("/date-wheel") || pathname.startsWith("/capsule-bucket");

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

        {/* 3. Center Elevated Hug Button */}
        <Link
          href="/hug"
          className="flex flex-col items-center -mt-5 group select-none"
          title="Tombol Darurat Pelukan"
        >
          <div
            className={cn(
              "h-13 w-13 rounded-full flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 active:scale-95",
              isHug
                ? "bg-gradient-to-tr from-accent to-pink-600 text-white ring-4 ring-accent/30 shadow-accent/40"
                : "bg-gradient-to-tr from-primary to-accent text-white shadow-primary/30"
            )}
          >
            <Heart className="h-6 w-6 fill-white animate-pulse" />
          </div>
          <span
            className={cn(
              "text-[10px] font-bold mt-1 tracking-tight",
              isHug ? "text-accent" : "text-appText-light group-hover:text-primary"
            )}
          >
            Peluk
          </span>
        </Link>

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
