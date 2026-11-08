"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  updateProfile,
  updatePartnerNickname,
  uploadAvatarFile,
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
  Camera,
  Heart,
  Trash2,
} from "lucide-react";
import { isMockMode, initMockStorage } from "@/lib/mockData";
import confetti from "canvas-confetti";

const AVATAR_PRESETS = [
  {
    id: "preset-cat",
    label: "Kucing Manis",
    url: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "preset-tulip",
    label: "Bunga Hangat",
    url: "https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "preset-sunset",
    label: "Senja Berdua",
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "preset-coffee",
    label: "Secangkir Kopi",
    url: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=200&q=80",
  },
  {
    id: "preset-bear",
    label: "Boneka Beruang",
    url: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=200&q=80",
  },
];

export default function SettingsPage() {
  const { profile, partner, couple, partnerDisplayName, signOut, lockApp, refreshUserData } = useAuth();

  // Profile Edit State
  const [usernameInput, setUsernameInput] = useState(profile?.username || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom Nickname for Partner State
  const [partnerNicknameInput, setPartnerNicknameInput] = useState("");
  const [isUpdatingNickname, setIsUpdatingNickname] = useState(false);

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

  useEffect(() => {
    if (couple && profile) {
      const currentNickname =
        couple.user1_id === profile.id
          ? couple.user1_nickname_for_user2 || ""
          : couple.user2_nickname_for_user1 || "";
      setPartnerNicknameInput(currentNickname);
    }
  }, [couple, profile]);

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
      toast.error("Nama profil tidak boleh kosong.");
      return;
    }

    setIsUpdatingProfile(true);
    try {
      await updateProfile({ username: usernameInput.trim() });
      await refreshUserData();
      toast.success("Nama profil pribadi berhasil diperbarui!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui profil";
      toast.error(msg);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Harap pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5MB.");
      return;
    }

    setIsUploadingAvatar(true);
    try {
      await uploadAvatarFile(file);
      await refreshUserData();
      toast.success("Foto profil baru berhasil dipasang!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto profil";
      toast.error(msg);
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSelectPresetAvatar = async (url: string) => {
    setIsUploadingAvatar(true);
    try {
      await updateProfile({ avatar_url: url });
      await refreshUserData();
      toast.success("Avatar pilihan berhasil dipasang!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memilih avatar";
      toast.error(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setIsUploadingAvatar(true);
    try {
      await updateProfile({ avatar_url: "" });
      await refreshUserData();
      toast.success("Foto profil telah dihapus.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus avatar";
      toast.error(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSavePartnerNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner) {
      toast.error("Hubungkan dengan pasangan terlebih dahulu.");
      return;
    }

    setIsUpdatingNickname(true);
    try {
      await updatePartnerNickname(partnerNicknameInput);
      await refreshUserData();
      toast.success(
        partnerNicknameInput.trim()
          ? `Panggilan sayang "${partnerNicknameInput.trim()}" berhasil disimpan!`
          : "Panggilan sayang direset ke nama profil pasangan."
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan panggilan sayang";
      toast.error(msg);
    } finally {
      setIsUpdatingNickname(false);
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
      localStorage.removeItem("kala_mock_user_profile");
      localStorage.removeItem("kala_mock_partner_profile");
      localStorage.removeItem("kala_mock_couple_profile");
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
            Kelola foto profil, panggilan sayang, koneksi pasangan, dan keamanan ruang privat Anda.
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

        {/* 1. Profile Picture & Personal Identity */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle>Foto & Identitas Pribadi</CardTitle>
            </div>
            <CardDescription>
              Atur foto profil dan nama akun utama Anda. Pasangan Anda di ponselnya tetap bisa memberi Anda panggilan sayang khusus tanpa mengubah nama profil asli di sini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Avatar Section */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-surface/70 border border-border">
              <div className="relative group">
                <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-primary/30 bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl shadow-sm">
                  {profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={profile.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{usernameInput?.charAt(0).toUpperCase() || "K"}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  aria-label="Ganti Foto Profil"
                  className="absolute bottom-0 right-0 p-1.5 rounded-full bg-primary text-white hover:bg-primary-hover shadow-md transition-transform active:scale-90"
                  title="Ganti Foto Profil"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <p className="text-xs font-semibold text-appText">Foto Profil Anda</p>
                <p className="text-[11px] text-appText-light">
                  Mendukung file gambar (JPG, PNG, WebP) maksimal 5MB.
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    isLoading={isUploadingAvatar}
                    className="gap-1.5 text-xs"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Pilih Foto Sendiri</span>
                  </Button>
                  {profile?.avatar_url && (
                    <Button
                      type="button"
                      variant="tertiary"
                      size="sm"
                      onClick={handleRemoveAvatar}
                      disabled={isUploadingAvatar}
                      className="text-xs text-appText-light hover:text-status-danger gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus Foto</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Preset Avatars */}
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-appText-light">
                Atau pilih avatar cepat:
              </p>
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPresetAvatar(preset.url)}
                    disabled={isUploadingAvatar}
                    className={`h-11 w-11 rounded-full overflow-hidden border-2 transition-all shrink-0 hover:scale-105 active:scale-95 ${
                      profile?.avatar_url === preset.url
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border/60 hover:border-primary/50"
                    }`}
                    title={preset.label}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Personal Display Name Form */}
            <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 border-t border-border/60">
              <Input
                label="Nama Profil Anda"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Contoh: Bima, Aisha"
                helperText="Nama asli akun Anda yang akan tersimpan di profil Anda."
                required
              />

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isUpdatingProfile}
                  className="gap-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Simpan Nama Profil</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 2. Custom Partner Nickname Card (Only active when paired) */}
        {partner && (
          <Card className="border-accent/40 bg-gradient-to-br from-surface to-accent/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-accent fill-accent" />
                <CardTitle>Panggilan Sayang untuk Pasangan</CardTitle>
              </div>
              <CardDescription>
                Beri nama panggilan khusus untuk pasangan Anda (misal: &ldquo;Sayangku&rdquo;, &ldquo;Aisha Sayang&rdquo;, &ldquo;Mas Ganteng&rdquo;).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePartnerNickname} className="space-y-4">
                <div className="p-3 rounded-xl bg-accent/10 border border-accent/20 text-xs text-appText space-y-1">
                  <p className="font-semibold text-accent">
                    💡 Hanya Tampil di Ponsel Anda:
                  </p>
                  <p className="text-appText-light">
                    Nama ini hanya akan terlihat di aplikasi ponsel Anda saat merujuk ke pasangan. Profil asli pasangan Anda (<strong>{partner.username}</strong>) tidak akan berubah sama sekali di ponselnya.
                  </p>
                </div>

                <div className="space-y-1">
                  <Input
                    label={`Panggilan Sayang untuk ${partner.username}`}
                    value={partnerNicknameInput}
                    onChange={(e) => setPartnerNicknameInput(e.target.value)}
                    placeholder={`Contoh: Sayangku, ${partner.username} Cantik`}
                    helperText={
                      partnerDisplayName !== partner.username
                        ? `Saat ini tampil sebagai: "${partnerDisplayName}" di aplikasi Anda.`
                        : `Saat ini menggunakan nama default pasangan: "${partner.username}".`
                    }
                  />
                </div>

                <div className="flex justify-end gap-2">
                  {partnerNicknameInput && (
                    <Button
                      type="button"
                      variant="tertiary"
                      size="sm"
                      onClick={() => setPartnerNicknameInput("")}
                      className="text-xs text-appText-light"
                    >
                      Reset ke Default
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isUpdatingNickname}
                    className="gap-1.5 text-xs bg-accent hover:bg-accent-hover text-white border-none"
                  >
                    <Heart className="h-3.5 w-3.5 fill-white" />
                    <span>Simpan Panggilan Sayang</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* 3. Partner Connection & Synchronization Card */}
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
                ? `Ruang ini tersinkronisasi 100% bersama ${partnerDisplayName}. Kenangan publik, mood harian, roda kencan, dan catatan bersama selalu identik di kedua ponsel.`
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
                    <div className="h-10 w-10 rounded-full overflow-hidden bg-status-success text-white flex items-center justify-center font-bold">
                      {partner.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={partner.avatar_url}
                          alt={partner.username}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <CheckCircle2 className="h-6 w-6" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-appText-light">Pasangan Anda:</p>
                      <h4 className="font-bold text-appText text-base">
                        {partnerDisplayName}{" "}
                        {partnerDisplayName !== partner.username && (
                          <span className="text-xs font-normal text-appText-light">
                            ({partner.username})
                          </span>
                        )}
                      </h4>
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

        {/* 4. Security Settings: Passcode & Text Key */}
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

        {/* 5. Actions: Quick Lock & Sign Out */}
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
