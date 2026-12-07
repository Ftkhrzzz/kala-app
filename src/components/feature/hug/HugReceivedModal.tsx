"use client";

import React, { useEffect } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { triggerHugHearts } from "@/lib/hugEffects";

interface HugReceivedModalProps {
  isOpen: boolean;
  partnerName: string;
  partnerAvatarUrl?: string | null;
  onComplete: () => Promise<void> | void;
  isCompleting?: boolean;
}

export const HugReceivedModal: React.FC<HugReceivedModalProps> = ({
  isOpen,
  partnerName,
  partnerAvatarUrl,
  onComplete,
  isCompleting = false,
}) => {
  useEffect(() => {
    if (isOpen) {
      triggerHugHearts({ originY: 0.56, intensity: "reply" });
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs transition-all animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-xs rounded-3xl border border-border/80 shadow-xl p-5 text-center animate-in zoom-in-95 duration-150"
        style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
      >
        {/* Icon / Avatar Simpel */}
        <div className="relative mx-auto mt-1 mb-2.5 h-16 w-16">
          <div className="h-16 w-16 rounded-full bg-primary/10 text-primary border-2 border-primary/30 flex items-center justify-center animate-hug-modal-glow overflow-hidden">
            {partnerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={partnerAvatarUrl}
                alt={partnerName}
                className="h-full w-full object-cover"
              />
            ) : (
              <Heart className="h-7 w-7 fill-primary text-primary animate-hug-heartbeat" />
            )}
          </div>
          {partnerAvatarUrl && (
            <span
              className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-full bg-gradient-to-tr from-primary to-accent text-white border-2 flex items-center justify-center shadow-xs"
              style={{ borderColor: "var(--color-surface-solid, #FFFFFF)" }}
            >
              <Heart className="h-3 w-3 fill-white text-white" />
            </span>
          )}
        </div>

        {/* Judul & Keterangan Simpel */}
        <h3 className="text-base font-bold text-appText mt-2">
          Pelukan dibalas!
        </h3>
        <p className="text-xs text-appText-light mt-1 px-1">
          {partnerName} sudah memelukmu kembali.
        </p>

        {/* Aksi Simpel */}
        <div className="pt-4">
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={isCompleting}
            onClick={onComplete}
            className="w-full rounded-2xl text-xs font-bold py-2.5 bg-gradient-to-r from-primary to-accent hover:opacity-95 shadow-md shadow-primary/25"
          >
            <span>Selesai</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
