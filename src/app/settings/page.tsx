"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  updateProfile,
  pairWithInviteCode,
  unlinkPartner,
  updateSecurityCredentials,
} from "@/services/auth";
import {
  User,
  Lock,
  KeyRound,
  HeartHandshake,
  LogOut,
  Copy,
  Check,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Unlink,
  ShieldCheck,
  Edit3,
} from "lucide-react";
import { isMockMode, initMockStorage } from "@/lib/mockData";
import confetti from "canvas-confetti";

export default function SettingsPage() {
  const { profile, partner, signOut, lockApp, refreshUserData } = useAuth();

  // Profile Edit State
  const [usernameInput, setUsernameInput] = useState(profile?.username || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Partner Pairing State
  const [partnerCodeInput, setPartnerCodeInput] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [copied, setCopied] = useState(false);

  // Security Credentials State
  const [passcode, setPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [textKey, setTextKey] = useState("");
  const [isUpdatingSecurity, setIsUpdatingSecurity] = useState(false);

  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (profile?.username) {
      setUsernameInput(profile.username);
    }
  }, [profile?.username]);

  const handleCopyCode = () => {
    if (profile?.invite_code) {
      navigator.clipboard.writeText(profile.invite_code);
      setCopied(true);
      toast.success("Kode undangan disalin ke papan klip!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      toast.error("Nama panggilan / username tidak boleh kosong.");
      return;
    }

    setIsUpdatingProfile(true);
    try {
      await updateProfile({ username: usernameInput.trim() });
      await refreshUserData();
      toast.success("Profil Anda berhasil diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui profil";
      toast.error(msg);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleConnectPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerCodeInput.trim()) {
      toast.error("Masukkan kode undangan pasangan terlebih dahulu.");
      return;
    }

    setIsPairing(true);
    try {
      await pairWithInviteCode(partnerCodeInput.trim());
      await refreshUserData();
      setPartnerCodeInput("");
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success("Selamat! Anda dan pasangan kini resmi terhubung.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghubungkan pasangan";
      toast.error(msg);
    } finally {
      setIsPairing(false);
    }
  };

  const handleUnlink = async () => {
    if (!confirm("Apakah Anda yakin ingin memutuskan koneksi pasangan sementara? (Anda bisa menghubungkannya kembali kapan saja)")) {
      return;
    }

    setIsUnlinking(true);
    try {
      await unlinkPartner();
      await refreshUserData();
      toast.success("Koneksi pasangan diputuskan. Anda kini berada dalam status belum terhubung.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memutuskan koneksi";
      toast.error(msg);
    } finally {
      setIsUnlinking(false);
    }
  };

  const handleQuickConnectDemo = async () => {
    setIsPairing(true);
    try {
      await pairWithInviteCode("KALA-AISHA");
      await refreshUserData();
      confetti({
        particleCount: 90,
        spread: 60,
        origin: { y: 0.6 },
      });
      toast.success("Berhasil terhubung dengan Aisha!");
    } finally {
      setIsPairing(false);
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
      localStorage.removeItem("kala_mock_paired");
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
            Kelola identitas, koneksi pasangan, dan keamanan ruang privat Anda.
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
                Anda sedang mencoba aplikasi tanpa Supabase. Passcode demo: <strong className="text-appText">123456</strong>, Kunci teks: <strong className="text-appText">kala-demo</strong>.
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
                <span>Reset Seluruh Data Demo ke Awal</span>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 1. Edit Profile Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle>Profil Pengguna</CardTitle>
            </div>
            <CardDescription>
              Ubah nama panggilan yang dilihat oleh pasangan Anda di seluruh fitur Kala.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-3 pb-2">
                <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl border border-primary/20 shrink-0">
                  {usernameInput?.charAt(0).toUpperCase() || profile?.username?.charAt(0).toUpperCase() || "K"}
                </div>
                <div className="flex-1">
                  <Input
                    label="Nama / Panggilan Sayang"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="Contoh: Bima, Aisha, Sayang"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isUpdatingProfile}
                  className="gap-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Simpan Perubahan Profil</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 2. Partner Connection & Synchronization Card */}
        <Card className={partner ? "border-status-success/40" : "border-status-warning/40"}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-5 w-5 text-accent" />
                <CardTitle>Koneksi Pasangan & Ruang Bersama</CardTitle>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  partner
                    ? "bg-status-success/20 text-status-success"
                    : "bg-status-warning/20 text-amber-800"
                }`}
              >
                {partner ? "Terhubung" : "Belum Terhubung"}
              </span>
            </div>
            <CardDescription>
              {partner
                ? `Ruang ini tersinkronisasi 100% bersama ${partner.username}. Kenangan publik, mood harian, roda kencan, dan catatan bersama selalu identik di kedua ponsel.`
                : "Kala bekerja secara eksklusif berdua. Hubungkan akun Anda dengan pasangan agar semua kenangan dan emosi tersinkronisasi bersama."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* My Invite Code */}
            <div className="p-3 rounded-lg bg-surface border border-border flex items-center justify-between">
              <div>
                <p className="text-xs text-appText-light font-medium uppercase tracking-wider">
                  Kode Undangan Anda
                </p>
                <p className="font-mono font-bold text-primary text-base mt-0.5">
                  {profile?.invite_code || "KALA-KAMU"}
                </p>
                <p className="text-[11px] text-appText-light mt-0.5">
                  Berikan kode ini kepada pasangan untuk dimasukkan di ponselnya.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleCopyCode} className="gap-1 text-xs">
                {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Disalin" : "Salin"}</span>
              </Button>
            </div>

            {partner ? (
              /* If Paired */
              <div className="space-y-3 pt-1">
                <div className="p-3.5 rounded-xl bg-status-success/10 border border-status-success/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-status-success text-white flex items-center justify-center font-bold">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs text-appText-light">Pasangan Anda:</p>
                      <h4 className="font-bold text-appText text-base">{partner.username}</h4>
                      <p className="text-[11px] text-status-success font-medium">
                        ✓ Ruang privat bersama aktif & tersinkronisasi
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleUnlink}
                    isLoading={isUnlinking}
                    className="gap-1.5 text-xs text-appText-light hover:text-status-danger"
                    title="Putuskan koneksi untuk mencoba pairing ulang"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    <span>Putuskan</span>
                  </Button>
                </div>
              </div>
            ) : (
              /* If Not Paired */
              <div className="space-y-3 pt-1">
                <form onSubmit={handleConnectPartner} className="space-y-3">
                  <Input
                    label="Masukkan Kode Undangan Pasangan"
                    placeholder="Contoh: KALA-AISHA"
                    value={partnerCodeInput}
                    onChange={(e) => setPartnerCodeInput(e.target.value.toUpperCase())}
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                    required
                  />
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isPairing}
                      className="w-full gap-1.5 text-xs"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      <span>Hubungkan Sekarang</span>
                    </Button>

                    {typeof window !== "undefined" && isMockMode() && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={handleQuickConnectDemo}
                        className="w-full gap-1.5 text-xs border-dashed border-primary/50 text-primary"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        <span>Koneksikan ke Aisha (Demo)</span>
                      </Button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3. Security Settings: Passcode & Text Key */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              <CardTitle>Keamanan & Kunci Akses</CardTitle>
            </div>
            <CardDescription>
              Perbarui 6-digit passcode atau kunci teks pemulihan Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateSecurity} className="space-y-4">
              <Input
                label="Passcode Baru (6 Angka)"
                type="password"
                maxLength={6}
                placeholder="6 digit angka"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                leftIcon={<Lock className="h-4 w-4" />}
                required
              />
              <Input
                label="Konfirmasi Passcode Baru"
                type="password"
                maxLength={6}
                placeholder="Ulangi 6 digit angka"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value.replace(/\D/g, ""))}
                leftIcon={<Lock className="h-4 w-4" />}
                required
              />
              <Input
                label="Kunci Teks Cadangan (Opsional)"
                type="text"
                placeholder="Frasa rahasia pemulihan"
                value={textKey}
                onChange={(e) => setTextKey(e.target.value)}
                leftIcon={<KeyRound className="h-4 w-4" />}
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

        {/* 4. Actions: Quick Lock & Sign Out */}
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
