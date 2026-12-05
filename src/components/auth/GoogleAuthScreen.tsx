"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";
import { useToast } from "@/components/ui/Toast";
import { enableMockMode, disableMockMode } from "@/lib/mockData";
import { Loader2, Sparkles, ShieldCheck } from "lucide-react";

interface GoogleAuthScreenProps {
  mode: "login" | "register";
}

const GoogleIcon: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

export const GoogleAuthScreen: React.FC<GoogleAuthScreenProps> = ({ mode }) => {
  const { user, loading } = useAuth();
  const { customization } = useCustomization();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const supabase = createClient();

  const isRegister = mode === "register";
  const isWallpaper = customization.bgMode === "image" && Boolean(customization.customBgImage);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const err = params.get("error");
      if (err) {
        const desc = params.get("error_description");
        toast.error(desc ? `Gagal masuk: ${desc}` : "Gagal masuk dengan Google. Silakan coba lagi.");
      }
    }
  }, [toast]);

  const handleGoogleAuth = async () => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    if (!supabaseUrl || supabaseUrl.includes("placeholder")) {
      toast.error("Supabase belum dikonfigurasi. Gunakan Mode Demo Lokal di bawah untuk mencoba.");
      return;
    }

    // Pastikan mode demo lokal dimatikan sebelum login akun asli
    disableMockMode();
    setIsGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) {
        toast.error(`Gagal menghubungkan Google: ${error.message}`);
        setIsGoogleLoading(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat masuk";
      toast.error(msg);
      setIsGoogleLoading(false);
    }
  };

  const handleEnableDemo = () => {
    enableMockMode();
    toast.success("Mode Demo Lokal aktif! Passcode: 123456");
    window.location.href = "/";
  };

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center p-5 relative ${
        isWallpaper ? "bg-transparent" : "bg-background"
      }`}
    >
      {isWallpaper && (
        <div
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("${customization.customBgImage}")` }}
        />
      )}

      <div className="relative z-10 w-full max-w-sm">
        {/* Brand Header */}
        <div className="text-center mb-7">
          <div className="inline-flex mb-3">
            <AppBrandIcon
              logo={customization.logo}
              className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white shadow-lg"
              iconClassName="h-8 w-8"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-appText">
            {customization.appName || "Kala"}
          </h1>
          <p className="text-xs text-appText-light mt-1">
            {customization.tagline || "Ruang privat eksklusif berdua."}
          </p>
        </div>

        {/* Simple Auth Card */}
        <div className="rounded-3xl bg-surface border border-border/80 shadow-modal p-6 sm:p-7 space-y-5">
          <div className="text-center space-y-1.5">
            <h2 className="text-lg font-bold text-appText">
              {isRegister ? "Buat Akun Baru" : "Masuk ke Ruang Berdua"}
            </h2>
            <p className="text-xs text-appText-light leading-relaxed">
              {isRegister
                ? "Daftar cepat dengan Google, lalu hubungkan dengan pasanganmu."
                : "Masuk dengan akun Google yang terhubung dengan pasanganmu."}
            </p>
          </div>

          {/* Primary Google Action */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isGoogleLoading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl border border-border bg-surface hover:bg-surface-muted/70 text-appText font-semibold text-sm shadow-2xs transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isGoogleLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <GoogleIcon className="h-5 w-5 shrink-0" />
            )}
            <span>
              {isGoogleLoading
                ? "Menghubungkan Google..."
                : isRegister
                ? "Daftar dengan Google"
                : "Lanjutkan dengan Google"}
            </span>
          </button>

          {isRegister && (
            <p className="text-[11px] text-appText-light text-center leading-relaxed px-2">
              Passcode 6-angka dapat diatur setelah masuk di menu{" "}
              <span className="font-medium text-appText">Pengaturan</span>.
            </p>
          )}

          {/* Subtle Divider */}
          <div className="relative py-0.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/70" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-surface px-2.5 text-appText-light">atau</span>
            </div>
          </div>

          {/* Demo Mode Shortcut */}
          <button
            type="button"
            onClick={handleEnableDemo}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl border border-dashed border-primary/40 text-primary hover:bg-primary/5 text-xs font-medium transition-all active:scale-[0.98] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Coba Mode Demo Lokal</span>
          </button>

          {/* Switch between Login & Register */}
          <p className="text-center text-xs text-appText-light pt-1">
            {isRegister ? (
              <>
                Sudah punya akun?{" "}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                  Masuk
                </Link>
              </>
            ) : (
              <>
                Belum punya akun?{" "}
                <Link href="/register" className="font-semibold text-primary hover:underline">
                  Buat akun
                </Link>
              </>
            )}
          </p>
        </div>

        {/* Minimal Privacy Note */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-appText-light mt-5">
          <ShieldCheck className="h-3.5 w-3.5 text-primary/70" />
          <span>Privat & aman dengan Passcode 6-angka</span>
        </div>
      </div>
    </div>
  );
};
