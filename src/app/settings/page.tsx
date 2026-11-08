"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { updateSecurityCredentials } from "@/services/auth";
import {
  User,
  Shield,
  Lock,
  KeyRound,
  HeartHandshake,
  LogOut,
  Copy,
  Check,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { isMockMode, initMockStorage } from "@/lib/mockData";

export default function SettingsPage() {
  const { profile, partner, signOut, lockApp, refreshUserData } = useAuth();
  const [passcode, setPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [textKey, setTextKey] = useState("");
  const [isUpdatingSecurity, setIsUpdatingSecurity] = useState(false);
  const [copied, setCopied] = useState(false);

  const toast = useToast();
  const router = useRouter();

  const handleCopyCode = () => {
    if (profile?.invite_code) {
      navigator.clipboard.writeText(profile.invite_code);
      setCopied(true);
      toast.success("Kode undangan disalin!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleUpdateSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.length !== 6 || !/^\d{6}$/.test(passcode)) {
      toast.error("Passcode harus terdiri dari tepat 6 angka.");
      return;
    }
    if (passcode !== confirmPasscode) {
      toast.error("Konfirmasi passcode tidak cocok.");
      return;
    }

    setIsUpdatingSecurity(true);
    try {
      await updateSecurityCredentials(passcode, textKey.trim() || undefined);
      await refreshUserData();
      setPasscode("");
      setConfirmPasscode("");
      setTextKey("");
      toast.success("Pengaturan keamanan berhasil diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui keamanan";
      toast.error(msg);
    } finally {
      setIsUpdatingSecurity(false);
    }
  };

  const handleSignOut = async () => {
    if (confirm("Apakah Anda yakin ingin keluar dari akun?")) {
      await signOut();
      router.push("/login");
    }
  };

  const handleResetDemo = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("kala_mock_data");
      initMockStorage();
      toast.success("Data demo berhasil direset ke kondisi awal!");
      window.location.reload();
    }
  };

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-appText">Pengaturan & Profil</h1>
          <p className="text-sm text-appText-light">
            Kelola profil privat, status koneksi pasangan, dan keamanan data Anda.
          </p>
        </div>

        {/* Demo Mode Notice */}
        {typeof window !== "undefined" && isMockMode() && (
          <Card className="border-accent/40 bg-accent/5">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" />
                <CardTitle className="text-base text-accent">Mode Demo Lokal Aktif</CardTitle>
              </div>
              <CardDescription>
                Anda sedang mencoba aplikasi tanpa Supabase. Seluruh data disimpan sementara di browser Anda. Passcode demo: <strong className="text-appText">123456</strong>, Kunci teks: <strong className="text-appText">kala-demo</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetDemo}
                className="gap-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Data Demo ke Awal</span>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Profile Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle>Profil Pengguna</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl border border-primary/20">
                {profile?.username?.charAt(0).toUpperCase() || "K"}
              </div>
              <div>
                <h3 className="font-semibold text-base text-appText">{profile?.username}</h3>
                <p className="text-xs text-appText-light">Akun Privat Kala</p>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-sm">
              <span className="text-appText-light">Kode Undangan Akun:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-primary">{profile?.invite_code}</span>
                <Button variant="icon" size="sm" onClick={handleCopyCode}>
                  {copied ? <Check className="h-4 w-4 text-status-success" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Partner Connection Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-accent" />
              <CardTitle>Status Pasangan</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {partner ? (
              <div className="p-3 rounded-lg bg-status-success/10 border border-status-success/30 flex items-center justify-between">
                <div>
                  <p className="text-xs text-appText-light">Terhubung dengan:</p>
                  <p className="text-base font-semibold text-appText">{partner.username}</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-status-success/20 text-status-success">
                  Aktif
                </span>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-status-warning/10 border border-status-warning/30 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-appText">Belum Terhubung</p>
                  <p className="text-xs text-appText-light">Hubungkan pasangan untuk menikmati seluruh fitur.</p>
                </div>
                <Link href="/pair">
                  <Button variant="primary" size="sm">
                    Hubungkan
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Settings: Passcode & Text Key */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <CardTitle>Perbarui Keamanan (Passcode & Kunci Teks)</CardTitle>
            </div>
            <CardDescription>
              Ubah 6-digit passcode pengunci aplikasi dan Hidden Vault.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateSecurity} className="space-y-4">
              <Input
                label="6-Digit Passcode Baru"
                type="password"
                maxLength={6}
                placeholder="••••••"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                leftIcon={<Lock className="h-4 w-4 text-appText-light" />}
                required
              />
              <Input
                label="Konfirmasi 6-Digit Passcode"
                type="password"
                maxLength={6}
                placeholder="••••••"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value.replace(/\D/g, ""))}
                leftIcon={<Lock className="h-4 w-4 text-appText-light" />}
                required
              />
              <Input
                label="Kunci Teks Cadangan Baru (Opsional)"
                type="text"
                placeholder="Frasa rahasia pemulihan"
                value={textKey}
                onChange={(e) => setTextKey(e.target.value)}
                leftIcon={<KeyRound className="h-4 w-4 text-appText-light" />}
                helperText="Digunakan jika lupa passcode 6-digit."
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isUpdatingSecurity}
                className="w-full mt-2"
              >
                Simpan Keamanan Baru
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {profile?.passcode_hash && (
            <Button
              variant="secondary"
              onClick={lockApp}
              className="w-full gap-2 text-sm"
            >
              <Lock className="h-4 w-4" />
              <span>Kunci Aplikasi Sekarang</span>
            </Button>
          )}
          <Button
            variant="danger"
            onClick={handleSignOut}
            className="w-full gap-2 text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar Akun</span>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

