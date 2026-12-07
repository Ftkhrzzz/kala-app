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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs transition-all animate-in fade-in duration-200">
      <div className="relative w-full max-w-xs bg-surface rounded-3xl border border-border/80 shadow-xl p-5 text-center animate-in zoom-in-95 duration-150">
        {/* Icon / Avatar Simpel */}
        <div className="mx-auto mt-1 mb-2 h-14 w-14 rounded-full bg-pink-50 text-pink-500 border border-pink-200/80 flex items-center justify-center animate-hug-modal-glow">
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
            <Heart className="h-7 w-7 fill-pink-500 text-pink-500 animate-hug-heartbeat" />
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
            variant="hug"
            size="md"
            disabled={isCompleting}
            onClick={onComplete}
            className="w-full rounded-xl text-xs font-bold py-2.5 shadow-sm shadow-pink-500/20"
          >
            <span>Selesai</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
