"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { PasscodeLock } from "@/components/auth/PasscodeLock";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { Spinner } from "@/components/ui/Spinner";
import { useRouter, usePathname } from "next/navigation";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isUnlocked } = useAuth();
  const { customization } = useCustomization();
  const router = useRouter();
  const pathname = usePathname();

  const isAuthRoute = pathname === "/login" || pathname === "/register";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="lg" label={`Membuka ${customization.appName || "Kala"}...`} />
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

  const isWallpaper = customization.bgMode === "image" && Boolean(customization.customBgImage);

  return (
    <div className={`min-h-screen flex flex-col relative ${isWallpaper ? "bg-transparent" : "bg-background"}`}>
      {isWallpaper && (
        <div
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat transition-all duration-300"
          style={{ backgroundImage: `url("${customization.customBgImage}")` }}
        />
      )}
      <div className="relative z-10 flex flex-col min-h-screen">
        <TopBar />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 pb-24 sm:pb-20">
          {children}
        </main>
        <BottomNav />
      </div>
    </div>
  );
};

