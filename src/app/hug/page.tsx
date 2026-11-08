"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { sendHugRequest, getActiveHugRequest, acknowledgeHugRequest, completeHugRequest } from "@/services/hug";
import { HugRequest } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import { Heart, CheckCircle2, Sparkles, PhoneCall, Volume2 } from "lucide-react";
import confetti from "canvas-confetti";

function playWarmChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.35);

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore audio restrictions
  }
}

export default function HugPage() {
  const { profile, partner, couple } = useAuth();
  const [activeHug, setActiveHug] = useState<HugRequest | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const toast = useToast();
  const supabase = createClient();

  const loadHug = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const hug = await getActiveHugRequest(couple.id);
      setActiveHug(hug);
    } catch (err) {
      console.error("Error loading hug:", err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadHug();

    if (!couple?.id || isMockMode()) return;

    // Realtime channel for instant hug notifications
    const channel = supabase
      .channel(`hug-channel-${couple.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "hug_requests",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadHug()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [couple?.id, loadHug, supabase]);

  const handleSendHug = async () => {
    if (!couple?.id) {
      toast.error("Hubungkan akun Anda dengan pasangan terlebih dahulu.");
      return;
    }

    setIsSending(true);
    setIsPulsing(true);

    try {
      const newHug = await sendHugRequest(couple.id);
      setActiveHug(newHug);

      // Trigger confetti celebration
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#FF7B9C", "#6B46C1", "#E57373"],
      });

      playWarmChime();

      // Vibration API if supported on mobile PWA
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([200, 100, 200]);
      }

      toast.success("Sinyal pelukan telah terkirim ke ponsel pasangan!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim pelukan";
      toast.error(msg);
    } finally {
      setIsSending(false);
      setTimeout(() => setIsPulsing(false), 1200);
    }
  };

  const handleAcknowledge = async () => {
    if (!activeHug) return;
    try {
      await acknowledgeHugRequest(activeHug.id);
      setActiveHug((prev) => (prev ? { ...prev, status: "acknowledged" } : null));
      playWarmChime();
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success("Pelukan diterima! Notifikasi cinta terkirim.");
    } catch {
      toast.error("Gagal menerima pelukan.");
    }
  };

  const handleComplete = async () => {
    if (!activeHug) return;
    try {
      await completeHugRequest(activeHug.id);
      setActiveHug(null);
      toast.success("Momen pelukan selesai disimpan.");
    } catch {
      toast.error("Gagal menyelesaikan.");
    }
  };

  const isRequester = activeHug?.requester_id === profile?.id;

  return (
    <AppShell>
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-appText">Tombol Pelukan Darurat</h1>
          <p className="text-sm text-appText-light mt-1">
            Satu sentuhan untuk mengirim sinyal hangat saat Anda membutuhkan dekapan dan perhatian pasangan.
          </p>
        </div>

        {/* Active Hug Status Card if any */}
        {activeHug && (
          <Card className="border-accent/40 bg-accent/5">
            <CardHeader className="text-center items-center pb-2">
              <div className="h-12 w-12 rounded-full bg-accent/20 text-accent flex items-center justify-center mb-1">
                <Sparkles className="h-6 w-6" />
              </div>
              <CardTitle className="text-base">
                {isRequester
                  ? "Sinyal Pelukan Anda Aktif"
                  : `${partner?.username || "Pasangan"} Sedang Membutuhkan Pelukan!`}
              </CardTitle>
              <CardDescription>
                {activeHug.status === "acknowledged"
                  ? "Pelukan telah direspon dan diterima berdua."
                  : isRequester
                  ? "Menunggu pasangan membuka notifikasi dan merespons..."
                  : "Pasangan baru saja menekan tombol ini. Luangkan waktu sejenak untuk menghubunginya."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center gap-2 pt-2">
              {!isRequester && activeHug.status === "pending" && (
                <Button
                  variant="hug"
                  size="sm"
                  onClick={handleAcknowledge}
                  className="gap-1.5"
                >
                  <Heart className="h-4 w-4 fill-white" />
                  <span>Kirim Pelukan Hangat Balik</span>
                </Button>
              )}
              {isRequester && activeHug.status === "pending" && isMockMode() && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAcknowledge}
                  className="gap-1.5 border-dashed border-accent/60 text-accent hover:bg-accent/10"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Simulasikan {partner?.username || "Pasangan"} Membalas</span>
                </Button>
              )}
              {activeHug.status === "acknowledged" && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleComplete}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                  <span>Selesai Berpelukan</span>
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Big Tactile Emergency Hug Button */}
        <div className="flex flex-col items-center justify-center py-8">
          <button
            type="button"
            onClick={handleSendHug}
            disabled={isSending}
            aria-label="Kirim sinyal butuh pelukan"
            className={`group relative h-48 w-48 sm:h-56 sm:w-56 rounded-full bg-gradient-to-tr from-[#E57373] via-[#FF7B9C] to-[#F65B82] text-white shadow-hug flex flex-col items-center justify-center transition-all duration-300 transform active:scale-90 hover:scale-105 select-none ${
              isPulsing ? "scale-110 ring-8 ring-accent/30" : ""
            }`}
          >
            {/* Animated Pulsing Rings */}
            <span className="absolute inset-0 rounded-full bg-accent/30 animate-ping -z-10 opacity-75" />
            <Heart className="h-16 w-16 sm:h-20 sm:w-20 fill-white drop-shadow-md group-hover:scale-110 transition-transform mb-2" />
            <span className="text-xl sm:text-2xl font-bold tracking-wide drop-shadow-sm">
              PELUK AKU
            </span>
            <span className="text-xs opacity-90 font-medium mt-1">
              {isSending ? "Mengirim..." : "Sentuh Sekali"}
            </span>
          </button>
        </div>

        {/* Warm Info Card */}
        <Card variant="flat" className="bg-surface/60 border border-border/80">
          <CardContent className="space-y-3 py-4 text-xs text-appText-light">
            <div className="flex items-start gap-2.5">
              <Heart className="h-4 w-4 text-accent shrink-0 mt-0.5 fill-accent" />
              <p>
                <strong>Kapan menggunakan ini?</strong> Kapanpun Anda merasa lelah setelah hari yang panjang, sedih, kesepian, atau sekadar rindu sentuhan pasangan.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Volume2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p>
                Sinyal langsung sampai ke perangkat pasangan tanpa perlu kata-kata panjang.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

