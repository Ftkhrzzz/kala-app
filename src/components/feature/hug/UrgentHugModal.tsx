"use client";

import React, { useState, useEffect } from "react";
import { Heart, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface UrgentHugNoticeProps {
  partnerName: string;
  partnerAvatarUrl?: string | null;
  onRespondHug: () => Promise<void> | void;
  isResponding?: boolean;
}

export const UrgentHugNotice: React.FC<UrgentHugNoticeProps> = ({
  partnerName,
  partnerAvatarUrl,
  onRespondHug,
  isResponding = false,
}) => {
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("kala_hug_remind_later") !== "true";
    }
    return true;
  });

  useEffect(() => {
    const handleReopen = () => setIsOpen(true);
    window.addEventListener("kala_hug_reopen_modal", handleReopen);
    return () => window.removeEventListener("kala_hug_reopen_modal", handleReopen);
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("kala_hug_remind_later", "true");
      window.dispatchEvent(new CustomEvent("kala_hug_remind_later"));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs transition-all animate-in fade-in duration-200">
      <div className="relative w-full max-w-xs bg-surface rounded-3xl border border-border/80 shadow-xl p-5 text-center animate-in zoom-in-95 duration-150">
        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-3.5 right-3.5 p-1 rounded-full text-appText-muted hover:text-appText hover:bg-surface-muted transition-colors cursor-pointer"
          title="Tutup"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Icon / Avatar Simpel */}
        <div className="mx-auto mt-1 mb-2 h-14 w-14 rounded-full bg-rose-50 text-rose-500 border border-rose-200/80 flex items-center justify-center animate-hug-modal-glow">
          {partnerAvatarUrl ? (
            <div className="h-full w-full rounded-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={partnerAvatarUrl}
                alt={partnerName}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <Heart className="h-7 w-7 fill-rose-500 text-rose-500 animate-hug-heartbeat" />
          )}
        </div>

        {/* Judul & Keterangan Simpel */}
        <h3 className="text-base font-bold text-appText mt-2">
          {partnerName} butuh pelukan
        </h3>
        <p className="text-xs text-appText-light mt-1 px-1">
          Kirim pelukan hangat untuknya sekarang.
        </p>

        {/* Aksi Simpel */}
        <div className="space-y-1.5 pt-4">
          <Button
            type="button"
            variant="hug"
            size="md"
            disabled={isResponding}
            onClick={onRespondHug}
            className="w-full rounded-xl text-xs font-bold py-2.5 shadow-sm shadow-rose-500/20"
          >
            <span>{isResponding ? "Mengirim..." : "Peluk Balik"}</span>
          </Button>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-1 text-xs text-appText-muted hover:text-appText transition-colors font-medium cursor-pointer"
          >
            Nanti saja
          </button>
        </div>
      </div>
    </div>
  );
};
