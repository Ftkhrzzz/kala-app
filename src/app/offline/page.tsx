"use client";

import React from "react";
import Link from "next/link";
import { WifiOff, RefreshCw, Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function OfflinePage() {
  const handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <div className="w-full max-w-sm flex flex-col items-center space-y-6">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-secondary/30 flex items-center justify-center text-primary">
            <WifiOff className="h-10 w-10 text-primary" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-accent flex items-center justify-center text-white shadow-sm">
            <Heart className="h-4 w-4 fill-white" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-appText">
            Sedang Tidak Terhubung
          </h1>
          <p className="text-sm text-appText-light leading-relaxed">
            Kala tetap menjaga ruang privat Anda dengan aman. Hubungkan kembali ke internet untuk menyinkronkan kenangan, suasana hati, dan pelukan bersama pasangan.
          </p>
        </div>

        <div className="w-full pt-4 space-y-3">
          <Button
            onClick={handleReload}
            className="w-full flex items-center justify-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Coba Muat Ulang
          </Button>

          <Link href="/" className="block">
            <Button variant="secondary" className="w-full">
              Kembali ke Beranda
            </Button>
          </Link>
        </div>

        <p className="text-xs text-appText-light pt-4">
          Kala — Ruang Privat & Aman Bersama
        </p>
      </div>
    </main>
  );
}

