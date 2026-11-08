"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Lock, HeartHandshake, ShieldCheck, User, Sparkles, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isMockMode } from "@/lib/mockData";

export const TopBar: React.FC = () => {
  const { profile, partner, partnerDisplayName, lockApp, switchRole } = useAuth();

  const handleRoleSwitch = () => {
    switchRole?.();
    window.location.reload();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-md border-b border-border transition-all">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg text-appText tracking-tight">Kala</span>
          </Link>
          {typeof window !== "undefined" && isMockMode() && (
            <span className="hidden xs:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-accent/20 text-accent border border-accent/30">
              <Sparkles className="h-2.5 w-2.5" />
              Demo Lokal
            </span>
          )}
        </div>

        {/* Partner Connection & Lock Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {typeof window !== "undefined" && isMockMode() && (
            <button
              onClick={handleRoleSwitch}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-accent/20 to-primary/20 hover:from-accent/30 hover:to-primary/30 border border-primary/30 text-xs font-semibold text-primary transition-all active:scale-95 shadow-2xs"
              title="Klik untuk berganti peran antara Kamu & Aisha"
            >
              <ArrowLeftRight className="h-3 w-3 text-accent" />
              <span className="hidden sm:inline">Peran:</span>
              <span className="font-bold text-appText">{profile?.username}</span>
              <span className="text-[10px] text-accent underline">(Tukar)</span>
            </button>
          )}

          {partner ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/30 text-xs font-medium text-primary">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-success"></span>
              </span>
              {partner.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={partner.avatar_url}
                  alt={partnerDisplayName}
                  className="h-4 w-4 rounded-full object-cover border border-primary/20"
                />
              ) : null}
              <span className="truncate max-w-[100px] sm:max-w-[140px]">
                {partnerDisplayName}
              </span>
            </div>
          ) : (
            <Link
              href="/pair"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-warning/20 text-xs font-medium text-amber-800 hover:bg-status-warning/30 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Hubungkan Pasangan</span>
            </Link>
          )}

          {/* Quick Lock Button */}
          {profile?.passcode_hash && (
            <Button
              variant="icon"
              size="sm"
              onClick={lockApp}
              title="Kunci Aplikasi"
              aria-label="Kunci Aplikasi Sekarang"
            >
              <Lock className="h-4 w-4 text-appText-light" />
            </Button>
          )}

          {/* Profile link */}
          <Link
            href="/settings"
            className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-semibold hover:bg-primary/20 transition-colors"
            title="Pengaturan & Profil"
          >
            {profile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.username}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              profile?.username?.charAt(0).toUpperCase() || <User className="h-4 w-4" />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};

