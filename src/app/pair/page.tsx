"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { pairWithInviteCode } from "@/services/auth";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { Copy, HeartHandshake, Check, ShieldCheck, ArrowRight } from "lucide-react";
import confetti from "canvas-confetti";

export default function PairPage() {
  const { profile, partner, refreshUserData } = useAuth();
  const [partnerCode, setPartnerCode] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const toast = useToast();

  const handleCopyCode = () => {
    if (profile?.invite_code) {
      navigator.clipboard.writeText(profile.invite_code);
      setCopied(true);
      toast.success("Kode undangan disalin ke papan klip!");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerCode.trim()) {
      toast.error("Harap masukkan kode undangan pasangan.");
      return;
    }

    setIsPairing(true);
    try {
      await pairWithInviteCode(partnerCode);
      await refreshUserData();
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success("Selamat! Anda dan pasangan telah resmi terhubung di Kala.");
      setTimeout(() => {
        router.push("/");
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghubungkan pasangan";
      toast.error(msg);
    } finally {
      setIsPairing(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-appText">Hubungkan Pasangan</h1>
          <p className="text-sm text-appText-light mt-1">
            Kala adalah ruang privat khusus dua orang. Hubungkan akun Anda dengan pasangan melalui kode undangan eksklusif.
          </p>
        </div>

        {partner ? (
          <Card className="border-status-success/40 bg-status-success/5">
            <CardHeader className="text-center items-center">
              <div className="h-16 w-16 rounded-full bg-status-success/20 text-status-success flex items-center justify-center mb-2">
                <HeartHandshake className="h-8 w-8" />
              </div>
              <CardTitle>Akun Anda Telah Terhubung!</CardTitle>
              <CardDescription>
                Anda terhubung dengan <strong className="text-appText">{partner.username}</strong>. Semua fitur bersama kini aktif.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button
                variant="primary"
                onClick={() => router.push("/")}
                className="gap-2"
              >
                Masuk ke Beranda <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* My Invite Code */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <CardTitle>Kode Undangan Anda</CardTitle>
                </div>
                <CardDescription>
                  Bagikan kode 8 karakter ini kepada pasangan Anda agar ia dapat menghubungkan akunnya dengan Anda.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-3.5 rounded-lg bg-secondary/20 border border-secondary/40">
                  <span className="font-mono text-xl sm:text-2xl font-bold tracking-widest text-primary">
                    {profile?.invite_code || "MEMUAT..."}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopyCode}
                    className="gap-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-status-success" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Salin</span>
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Input Partner Code */}
            <Card>
              <CardHeader>
                <CardTitle>Masukkan Kode Undangan Pasangan</CardTitle>
                <CardDescription>
                  Jika pasangan Anda telah memberikan kodenya, masukkan di bawah untuk langsung terhubung.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePair} className="space-y-4">
                  <Input
                    placeholder="Contoh: 8A4B29CD"
                    value={partnerCode}
                    onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                    className="font-mono uppercase text-center text-lg tracking-widest"
                    maxLength={8}
                    required
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    isLoading={isPairing}
                  >
                    Hubungkan dengan Pasangan
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}

