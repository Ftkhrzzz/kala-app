"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { HeartHandshake, User } from "lucide-react";

export const TopBar: React.FC = () => {
  const { profile } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-md border-b border-border transition-all">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <span className="font-semibold text-lg text-appText tracking-tight">Kala</span>
        </Link>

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
    </header>
  );
};

