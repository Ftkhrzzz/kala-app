"use client";

import React, { useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { PasscodeLock } from "@/components/auth/PasscodeLock";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";
import { Spinner } from "@/components/ui/Spinner";
import { useRouter, usePathname } from "next/navigation";
import { useCoupleRealtime } from "@/hooks/useCoupleRealtime";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isUnlocked } = useAuth();
  const { customization } = useCustomization();
  useCoupleRealtime();
  const router = useRouter();
  const pathname = usePathname();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [pathname]);

  const isBypassRoute =
    pathname === "/login" || pathname === "/register" || pathname === "/offline";

  useEffect(() => {
    if (!loading && !user && !isBypassRoute) {
      router.replace("/login");
    }
  }, [loading, user, isBypassRoute, router]);

  // If on auth or offline route, render children directly without shell
  if (isBypassRoute) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="lg" label={`Membuka ${customization.appName || "Kala"}...`} />
      </div>
    );
  }

  // If not logged in, wait for effect redirect to /login
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="md" label="Mengarahkan ke halaman masuk..." />
      </div>
    );
  }

  // If locked, render the Passcode Lock screen
  if (profile?.passcode_hash && !isUnlocked) {
    return <PasscodeLock />;
  }

  const isWallpaper = customization.bgMode === "image" && Boolean(customization.customBgImage);

  return (
    <div className={`h-[100dvh] w-full overflow-hidden flex flex-col relative ${isWallpaper ? "bg-transparent" : "bg-background"}`}>
      {isWallpaper && (
        <div
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat transition-all duration-300"
          style={{ backgroundImage: `url("${customization.customBgImage}")` }}
        />
      )}
      <div className="relative z-10 flex flex-col h-full w-full overflow-hidden">
        <TopBar />
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overscroll-none">
          <main className="max-w-4xl w-full mx-auto px-4 py-6 pb-10">
            {children}
          </main>
        </div>
        <BottomNav />
      </div>
    </div>
  );
};

