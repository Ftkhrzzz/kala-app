"use client";

import React, { useEffect } from "react";
import { AlertCircle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled Application Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
      <div className="w-full max-w-sm flex flex-col items-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-status-danger/10 text-status-danger flex items-center justify-center">
          <AlertCircle className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-appText">
            Terjadi Kendala Teknis
          </h2>
          <p className="text-sm text-appText-light">
            Ruang privat Anda tetap aman. Silakan muat ulang halaman atau coba lagi.
          </p>
        </div>

        <div className="w-full space-y-3 pt-2">
          <Button
            onClick={() => reset()}
            className="w-full flex items-center justify-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Coba Lagi
          </Button>

          <Link href="/" className="block">
            <Button variant="secondary" className="w-full flex items-center justify-center gap-2">
              <Home className="h-4 w-4" />
              Kembali ke Beranda
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

