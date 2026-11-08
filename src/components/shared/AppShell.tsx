"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { PasscodeLock } from "@/components/auth/PasscodeLock";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { Spinner } from "@/components/ui/Spinner";
import { useRouter, usePathname } from "next/navigation";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isUnlocked } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isAuthRoute = pathname === "/login" || pathname === "/register";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="lg" label="Membuka Kala..." />
      </div>
    );
  }

  // If not logged in and not on auth page, redirect to login
  if (!user && !isAuthRoute) {
    router.replace("/login");
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="md" label="Mengarahkan ke halaman masuk..." />
      </div>
    );
  }

  // If on auth route, render children directly without shell
  if (isAuthRoute) {
    return <>{children}</>;
  }

  // If locked, render the Passcode Lock screen
  if (profile?.passcode_hash && !isUnlocked) {
    return <PasscodeLock />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <TopBar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 pb-24 sm:pb-20">
        {children}
      </main>
      <BottomNav />
    </div>
  );
};

