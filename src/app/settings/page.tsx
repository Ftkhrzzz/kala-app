"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import {
  updateProfile,
  updatePartnerNickname,
  uploadAvatarFile,
  removeAvatarFile,
  pairWithInviteCode,
  requestUnlinkPartner,
  cancelUnlinkPartner,
  confirmUnlinkPartner,
  updateSecurityCredentials,
} from "@/services/auth";
import {
  Lock,
  HeartHandshake,
  LogOut,
  Copy,
  Check,
  Camera,
  Heart,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  User,
  Palette,
  ShieldCheck,
  Sliders,
  ChevronDown,
  Bell,
  BellOff,
  Send,
  Volume2,
  VolumeX,
  Clock,
  AlertCircle,
} from "lucide-react";
import { ThemeCustomizationCard } from "@/components/feature/settings/ThemeCustomizationCard";
import {
  isSoundEnabled,
  setSoundEnabled as persistSoundEnabled,
  playSound,
} from "@/lib/sound";
import {
  getPushStatus,
  subscribeToPush,
  unsubscribeFromPush,
  sendTestPushToSelf,
  notifyPartnerPush,
  PushStatus,
} from "@/services/push";
import confetti from "canvas-confetti";

const CANVAS_SIZE = 300;
const CIRCLE_RADIUS = 120; // Diameter 240px

interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onSave: (croppedFile: File) => Promise<void>;
  isSaving: boolean;
}

const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  isOpen,
  imageSrc,
  onClose,
  onSave,
  isSaving,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!imageSrc) {
      setImgElement(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      setImgElement(img);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgElement) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const minScale = Math.max(
      (CIRCLE_RADIUS * 2) / imgElement.naturalWidth,
      (CIRCLE_RADIUS * 2) / imgElement.naturalHeight
    );
    const scale = minScale * zoom;
    const w = imgElement.naturalWidth * scale;
    const h = imgElement.naturalHeight * scale;

    const maxPanX = Math.max(0, (w - CIRCLE_RADIUS * 2) / 2);
    const maxPanY = Math.max(0, (h - CIRCLE_RADIUS * 2) / 2);
    const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, pan.x));
    const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, pan.y));

    ctx.clearRect(0, 0, width, height);

    // 1. Gambar foto
    const imgX = (width - w) / 2 + clampedPanX;
    const imgY = (height - h) / 2 + clampedPanY;
    ctx.drawImage(imgElement, imgX, imgY, w, h);

    // 2. Lapisan gelap di luar lingkaran (masking)
    ctx.save();
    ctx.fillStyle = "rgba(10, 8, 18, 0.65)";
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.arc(width / 2, height / 2, CIRCLE_RADIUS, 0, Math.PI * 2, true);
    ctx.fill();

    // 3. Garis tepi lingkaran
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 123, 156, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, CIRCLE_RADIUS - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, [imgElement, zoom, pan]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    setPan((prev) => ({
      x: prev.x + dx,
      y: prev.y + dy,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setZoom((prev) => Math.min(3, Math.max(1, prev - e.deltaY * 0.002)));
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSave = async () => {
    if (!imgElement) return;

    const width = CANVAS_SIZE;
    const height = CANVAS_SIZE;

    const minScale = Math.max(
      (CIRCLE_RADIUS * 2) / imgElement.naturalWidth,
      (CIRCLE_RADIUS * 2) / imgElement.naturalHeight
    );
    const scale = minScale * zoom;
    const w = imgElement.naturalWidth * scale;
    const h = imgElement.naturalHeight * scale;

    const maxPanX = Math.max(0, (w - CIRCLE_RADIUS * 2) / 2);
    const maxPanY = Math.max(0, (h - CIRCLE_RADIUS * 2) / 2);
    const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, pan.x));
    const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, pan.y));

    const imgX = (width - w) / 2 + clampedPanX;
    const imgY = (height - h) / 2 + clampedPanY;

    // Koordinat crop pada gambar asli
    const sx = Math.max(0, (width / 2 - CIRCLE_RADIUS - imgX) / scale);
    const sy = Math.max(0, (height / 2 - CIRCLE_RADIUS - imgY) / scale);
    const sSize = (CIRCLE_RADIUS * 2) / scale;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = 512;
    exportCanvas.height = 512;
    const expCtx = exportCanvas.getContext("2d");
    if (!expCtx) return;

    expCtx.drawImage(
      imgElement,
      sx,
      sy,
      sSize,
      sSize,
      0,
      0,
      512,
      512
    );

    const blob = await new Promise<Blob | null>((resolve) =>
      exportCanvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
    );

    if (blob) {
      const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
      await onSave(file);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Sesuaikan Foto Profil"
      description="Geser dan atur perbesaran foto agar pas di lingkaran."
      maxWidth="sm"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            onClick={onClose}
            disabled={isSaving}
            className="text-xs"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleSave}
            isLoading={isSaving}
            className="text-xs"
          >
            Simpan Foto
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-2">
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="w-[280px] h-[280px] rounded-2xl cursor-grab active:cursor-grabbing touch-none select-none shadow-md border border-border/80 bg-neutral-950"
          />
        </div>

        {/* Zoom & Reset Controls */}
        <div className="space-y-2">
          <div className="flex items-center gap-3 px-3">
            <ZoomOut className="h-4 w-4 text-appText-light shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step="0.02"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-full accent-primary h-2 bg-surface-muted rounded-lg cursor-pointer"
            />
            <ZoomIn className="h-4 w-4 text-appText-light shrink-0" />
          </div>

          <div className="flex items-center justify-between px-3 text-[11px] text-appText-light">
            <span>Zoom: {zoom.toFixed(1)}x</span>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1 hover:text-appText transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset posisi
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default function SettingsPage() {
  const { profile, partner, couple, partnerDisplayName, signOut, lockApp, refreshUserData } = useAuth();

  // Profile Edit State
  const [usernameInput, setUsernameInput] = useState(profile?.username || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Avatar Crop/Adjustment Modal State
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  // Custom Nickname for Partner State
  const [partnerNicknameInput, setPartnerNicknameInput] = useState("");
  const [isUpdatingNickname, setIsUpdatingNickname] = useState(false);

  // Partner Pairing State
  const [partnerCodeInput, setPartnerCodeInput] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [unlinkModalOpen, setUnlinkModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Security Credentials State
  const [passcode, setPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [textKey, setTextKey] = useState("");
  const [isUpdatingSecurity, setIsUpdatingSecurity] = useState(false);

  // Push Notification State
  const [pushStatus, setPushStatus] = useState<PushStatus>("unsubscribed");
  const [isTogglingPush, setIsTogglingPush] = useState(false);
  const [isSendingTestPush, setIsSendingTestPush] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState(true);

  // Accordion Menu State (Grouped / Dibungkus menu)
  type SettingsMenu = "profile" | "partner" | "theme" | "notifications" | "security" | "account" | null;
  const [activeMenu, setActiveMenu] = useState<SettingsMenu>(null);

  const toggleMenu = (menu: SettingsMenu) => {
    setActiveMenu((prev) => (prev === menu ? null : menu));
  };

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

  useEffect(() => {
    getPushStatus().then(setPushStatus).catch(() => {});
    setSoundEnabledState(isSoundEnabled());
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    persistSoundEnabled(next);
    setSoundEnabledState(next);
    if (next) {
      playSound("notify");
    }
  };

  const handleTogglePush = async () => {
    setIsTogglingPush(true);
    try {
      if (pushStatus === "subscribed") {
        await unsubscribeFromPush();
        setPushStatus("unsubscribed");
        toast.success("Notifikasi HP dimatikan untuk perangkat ini.");
      } else {
        await subscribeToPush();
        const status = await getPushStatus();
        setPushStatus(status);
        toast.success("Notifikasi HP aktif!");
      }
    } catch (err: unknown) {
      const status = await getPushStatus();
      setPushStatus(status);
      toast.error(err instanceof Error ? err.message : "Gagal mengatur notifikasi HP");
    } finally {
      setIsTogglingPush(false);
    }
  };

  const handleTestPush = async () => {
    setIsSendingTestPush(true);
    try {
      const res = await sendTestPushToSelf();
      if (res.sent > 0) {
        toast.success("Tes notifikasi dikirim ke perangkat ini!");
      } else {
        toast.error("Belum ada langganan notifikasi yang aktif atau server belum dikonfigurasi.");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim tes notifikasi");
    } finally {
      setIsSendingTestPush(false);
    }
  };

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

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const reader = new FileReader();
    reader.onload = () => {
      setCropImageSrc(reader.result as string);
      setIsCropModalOpen(true);
    };
    reader.onerror = () => {
      toast.error("Gagal membaca file gambar.");
    };
    reader.readAsDataURL(file);
  };

  const handleCancelCrop = () => {
    setIsCropModalOpen(false);
    setCropImageSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveCroppedAvatar = async (croppedFile: File) => {
    setIsUploadingAvatar(true);
    try {
      await uploadAvatarFile(croppedFile);
      await refreshUserData();
      toast.success("Foto profil berhasil diperbarui!");
      handleCancelCrop();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto profil";
      toast.error(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setIsUploadingAvatar(true);
    try {
      await removeAvatarFile();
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

  const isUnlinkRequestedByMe = Boolean(
    couple?.unlink_requested_by && couple.unlink_requested_by === profile?.id
  );
  const isUnlinkRequestedByPartner = Boolean(
    couple?.unlink_requested_by && couple.unlink_requested_by !== profile?.id
  );

  const handleRequestUnlink = async () => {
    if (!couple?.id || !profile?.id) return;
    setIsUnlinking(true);
    try {
      await requestUnlinkPartner(couple.id, profile.id);
      await refreshUserData();
      setUnlinkModalOpen(false);
      notifyPartnerPush({
        title: "Putuskan koneksi",
        body: "{sender} mengajukan putuskan koneksi",
        url: "/settings",
        tag: "kala-unlink",
      });
      toast.success(`Pengajuan putuskan koneksi dikirim ke ${partnerDisplayName}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengajukan pemutusan koneksi";
      toast.error(msg);
    } finally {
      setIsUnlinking(false);
    }
  };

  const handleCancelUnlink = async () => {
    if (!couple?.id) return;
    setIsUnlinking(true);
    try {
      await cancelUnlinkPartner(couple.id);
      await refreshUserData();
      toast.success("Pengajuan putuskan koneksi dibatalkan.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal membatalkan pengajuan";
      toast.error(msg);
    } finally {
      setIsUnlinking(false);
    }
  };

  const handleApproveUnlink = async () => {
    setIsUnlinking(true);
    try {
      await confirmUnlinkPartner();
      await refreshUserData();
      toast.success("Koneksi pasangan telah diputuskan atas persetujuan berdua.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memutuskan koneksi";
      toast.error(msg);
    } finally {
      setIsUnlinking(false);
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

  return (
      <div className="max-w-xl mx-auto space-y-4 pb-8">
        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <h1 className="text-xl font-bold tracking-tight text-appText">Pengaturan</h1>
        </div>

        {/* Quick Profile Summary Card */}
        <div className="p-4 rounded-3xl bg-surface border border-border/80 shadow-2xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-primary/20 bg-primary/10 flex items-center justify-center text-primary font-bold text-base shrink-0">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt={profile.username} className="h-full w-full object-cover" />
              ) : (
                <span>{profile?.username?.charAt(0).toUpperCase() || "K"}</span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-appText truncate">{profile?.username || "Pengguna Kala"}</h2>
              <p className="text-xs text-appText-light truncate">
                {partner ? `Berpasangan dengan ${partnerDisplayName}` : "Belum terhubung pasangan"}
              </p>
            </div>
          </div>
          <span
            className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
              partner
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25"
            }`}
          >
            {partner ? "Terhubung" : "Mandiri"}
          </span>
        </div>

        {/* Grouped Accordion Menus (Dibungkus Menu) */}
        <div className="space-y-2.5">
          {/* 1. Profil Kamu */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("profile")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/20 flex items-center justify-center shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-appText truncate">Profil Kamu</h3>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "profile" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "profile" && (
              <div className="px-4 pb-4 pt-1 border-t border-border/50 space-y-4 animate-in fade-in duration-200">
                {/* Avatar + nama */}
                <div className="flex items-center gap-4 pt-2">
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      title="Pilih foto profil"
                      className="h-16 w-16 rounded-full overflow-hidden border-2 border-primary/20 bg-primary/10 flex items-center justify-center text-primary font-bold text-xl cursor-pointer hover:border-primary/50 transition-all block group relative"
                    >
                      {profile?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt={profile.username}
                          className="h-full w-full object-cover group-hover:opacity-90 transition-opacity"
                        />
                      ) : (
                        <span>{usernameInput?.charAt(0).toUpperCase() || "K"}</span>
                      )}
                      <span className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Camera className="h-4 w-4" />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="absolute bottom-0 right-0 p-1 rounded-full bg-primary text-white shadow-sm active:scale-90 transition-transform cursor-pointer"
                      title="Ganti Foto"
                    >
                      <Camera className="h-3 w-3" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileSelect}
                      className="hidden"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-appText-light mb-1">Nama profil</p>
                    <form onSubmit={handleSaveProfile} className="flex gap-2">
                      <input
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        placeholder="Nama kamu"
                        className="flex-1 min-w-0 bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-1.5 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
                        required
                      />
                      <Button type="submit" variant="primary" size="sm" isLoading={isUpdatingProfile} className="text-xs shrink-0">
                        Simpan
                      </Button>
                    </form>
                  </div>
                </div>

                {profile?.avatar_url && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={isUploadingAvatar}
                    className="text-[11px] text-appText-light hover:text-status-danger transition-colors cursor-pointer"
                  >
                    Hapus foto profil
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. Pasangan & Koneksi */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("partner")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-pink-500/10 text-pink-500 border border-pink-500/20 flex items-center justify-center shrink-0">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-appText truncate">Pasangan & Koneksi</h3>
                    <span
                      className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                        isUnlinkRequestedByPartner
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                          : isUnlinkRequestedByMe
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25"
                          : partner
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25"
                      }`}
                    >
                      {isUnlinkRequestedByPartner
                        ? "Perlu Persetujuan"
                        : isUnlinkRequestedByMe
                        ? "Menunggu"
                        : partner
                        ? "Terhubung"
                        : "Belum"}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "partner" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "partner" && (
              <div className="px-4 pb-4 pt-1 border-t border-border/50 space-y-3.5 animate-in fade-in duration-200">
                {/* Kode undangan */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-muted/60 border border-border/60 mt-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-appText-light uppercase tracking-wider">Kode undanganmu</p>
                    <p className="font-mono font-bold text-primary text-sm mt-0.5 truncate">{profile?.invite_code || "KALA-KAMU"}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={handleCopyCode} className="gap-1 text-xs shrink-0">
                    {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Disalin!" : "Salin"}</span>
                  </Button>
                </div>

                {partner ? (
                  <>
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-status-success/8 border border-status-success/25">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full overflow-hidden bg-status-success/20 text-status-success flex items-center justify-center font-bold text-sm shrink-0">
                          {partner.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={partner.avatar_url} alt={partner.username} className="h-full w-full object-cover" />
                          ) : (
                            partner.username?.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-appText truncate">{partnerDisplayName}</p>
                          <p className="text-[11px] text-status-success">Terhubung</p>
                        </div>
                      </div>
                      {!couple?.unlink_requested_by && (
                        <Button
                          variant="tertiary"
                          size="sm"
                          onClick={() => setUnlinkModalOpen(true)}
                          disabled={isUnlinking}
                          className="text-[11px] text-appText-light hover:text-status-danger shrink-0"
                        >
                          Putuskan
                        </Button>
                      )}
                    </div>

                    {isUnlinkRequestedByMe && (
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-amber-800 flex items-center gap-1.5 min-w-0">
                          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span>Menunggu persetujuan {partnerDisplayName} untuk memutus koneksi</span>
                        </span>
                        <button
                          type="button"
                          disabled={isUnlinking}
                          onClick={handleCancelUnlink}
                          className="text-[11px] font-bold text-status-error hover:underline shrink-0 cursor-pointer"
                        >
                          Batalkan
                        </button>
                      </div>
                    )}

                    {isUnlinkRequestedByPartner && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs space-y-2">
                        <p className="text-[11px] font-bold text-red-800 flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                          <span>{partnerDisplayName} mengajukan putuskan koneksi</span>
                        </p>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isUnlinking}
                            onClick={handleCancelUnlink}
                            className="text-xs h-7 px-2.5 rounded-lg"
                          >
                            Tolak
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            isLoading={isUnlinking}
                            onClick={handleApproveUnlink}
                            className="text-xs h-7 px-2.5 rounded-lg font-bold"
                          >
                            Setujui Putuskan
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Panggilan Sayang */}
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-semibold text-appText">Panggilan sayang</p>
                      <form onSubmit={handleSavePartnerNickname} className="flex gap-2">
                        <input
                          value={partnerNicknameInput}
                          onChange={(e) => setPartnerNicknameInput(e.target.value)}
                          placeholder="Tulis panggilan sayang"
                          className="flex-1 min-w-0 bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-1.5 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
                        />
                        <Button type="submit" variant="primary" size="sm" isLoading={isUpdatingNickname} className="text-xs shrink-0">
                          Simpan
                        </Button>
                      </form>
                      {partnerNicknameInput && partnerDisplayName !== partner.username && (
                        <button
                          type="button"
                          onClick={() => setPartnerNicknameInput("")}
                          className="text-[11px] text-appText-light hover:text-appText transition-colors cursor-pointer"
                        >
                          Reset ke nama default
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleConnectPartner} className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-appText">Hubungkan dengan Pasangan</p>
                    <input
                      placeholder="Masukkan kode pasangan"
                      value={partnerCodeInput}
                      onChange={(e) => setPartnerCodeInput(e.target.value.toUpperCase())}
                      className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60 font-mono"
                      required
                    />
                    <Button type="submit" variant="primary" size="sm" isLoading={isPairing} className="w-full text-xs gap-1.5">
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Hubungkan
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* 3. Tema Aplikasi */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("theme")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-purple-500/10 text-purple-500 border border-purple-500/20 flex items-center justify-center shrink-0">
                  <Palette className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-appText truncate">Tema Aplikasi</h3>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "theme" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "theme" && (
              <div className="px-4 pb-4 pt-1 border-t border-border/50 animate-in fade-in duration-200">
                <ThemeCustomizationCard embedded />
              </div>
            )}
          </div>

          {/* 4. Notifikasi HP */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("notifications")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Bell className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-appText truncate">Notifikasi HP</h3>
                    <span
                      className={`text-[9px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        pushStatus === "subscribed"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                          : pushStatus === "denied"
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25"
                          : "bg-surface-muted text-appText-light border border-border/60"
                      }`}
                    >
                      {pushStatus === "subscribed"
                        ? "Aktif"
                        : pushStatus === "denied"
                        ? "Diblokir"
                        : pushStatus === "unsupported"
                        ? "Tidak Didukung"
                        : pushStatus === "unconfigured"
                        ? "Belum Disetel"
                        : "Nonaktif"}
                    </span>
                  </div>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "notifications" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "notifications" && (
              <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-3 animate-in fade-in duration-200">
                {pushStatus === "denied" && (
                  <p className="text-[11px] text-status-error bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5">
                    Izin notifikasi diblokir. Aktifkan di pengaturan browser/HP untuk situs ini.
                  </p>
                )}

                {pushStatus === "unconfigured" && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5">
                    VAPID key notifikasi belum dipasang di Vercel Environment Variables.
                  </p>
                )}

                {pushStatus === "unsupported" && (
                  <p className="text-[11px] text-appText-light bg-surface-muted/70 border border-border/60 rounded-xl p-2.5">
                    Browser ini belum mendukung Web Push. Di iPhone, pasang dulu Kala ke Home Screen.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={pushStatus === "subscribed" ? "secondary" : "primary"}
                    onClick={handleTogglePush}
                    isLoading={isTogglingPush}
                    disabled={pushStatus === "unsupported" || pushStatus === "unconfigured"}
                    className="flex-1 text-xs gap-1.5"
                  >
                    {pushStatus === "subscribed" ? (
                      <>
                        <BellOff className="h-3.5 w-3.5" />
                        <span>Matikan Notifikasi</span>
                      </>
                    ) : (
                      <>
                        <Bell className="h-3.5 w-3.5" />
                        <span>Aktifkan Notifikasi HP</span>
                      </>
                    )}
                  </Button>

                  {pushStatus === "subscribed" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleTestPush}
                      isLoading={isSendingTestPush}
                      className="text-xs gap-1.5 shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Tes</span>
                    </Button>
                  )}
                </div>

                {/* Suara Interaksi */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-muted/60 border border-border/60">
                  <div className="flex items-center gap-2 min-w-0">
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-appText-light shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-appText">Suara Interaksi</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                      soundEnabled
                        ? "bg-primary text-white"
                        : "bg-surface border border-border text-appText-light"
                    }`}
                  >
                    {soundEnabled ? "Aktif" : "Mati"}
                  </button>
                </div>

                <p className="text-[10px] text-appText-light leading-relaxed">
                  Untuk iPhone, buka dari Home Screen agar notif muncul.
                </p>
              </div>
            )}
          </div>

          {/* 5. Keamanan & Privasi */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("security")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-appText truncate">Keamanan & Privasi</h3>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "security" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "security" && (
              <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-3 animate-in fade-in duration-200">
                <form onSubmit={handleUpdateSecurity} className="space-y-3">
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Passcode baru (6 angka)"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
                    required
                  />
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Konfirmasi passcode baru"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Kunci teks cadangan (opsional)"
                    value={textKey}
                    onChange={(e) => setTextKey(e.target.value)}
                    className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
                  />
                  <Button type="submit" variant="primary" size="sm" isLoading={isUpdatingSecurity} className="w-full text-xs font-semibold">
                    Simpan Keamanan
                  </Button>
                </form>
              </div>
            )}
          </div>

          {/* 5. Akun & Sesi */}
          <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => toggleMenu("account")}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-muted/30 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-2xl bg-slate-500/10 text-slate-500 border border-slate-500/20 flex items-center justify-center shrink-0">
                  <Sliders className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-appText truncate">Akun & Sesi</h3>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-appText-light transition-transform duration-200 shrink-0 ml-2",
                  activeMenu === "account" && "rotate-180 text-primary"
                )}
              />
            </button>

            {activeMenu === "account" && (
              <div className="px-4 pb-4 pt-2 border-t border-border/50 space-y-3 animate-in fade-in duration-200">
                <div className="space-y-2 pt-1">
                  {profile?.passcode_hash && (
                    <Button variant="secondary" onClick={lockApp} className="w-full gap-2 text-xs py-2.5">
                      <Lock className="h-4 w-4" />
                      Kunci Aplikasi Sekarang
                    </Button>
                  )}
                  <Button variant="danger" onClick={handleSignOut} className="w-full gap-2 text-xs py-2.5">
                    <LogOut className="h-4 w-4" />
                    Keluar dari Akun
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Sesuaikan Foto Profil */}
        <AvatarCropModal
          isOpen={isCropModalOpen}
          imageSrc={cropImageSrc}
          onClose={handleCancelCrop}
          onSave={handleSaveCroppedAvatar}
          isSaving={isUploadingAvatar}
        />

        {/* Modal Konfirmasi Putuskan Koneksi */}
        <Modal
          isOpen={unlinkModalOpen}
          onClose={() => setUnlinkModalOpen(false)}
          title="Ajukan Putuskan Koneksi?"
          description="Koneksi tidak bisa diputuskan sepihak. Pasangan harus menyetujui terlebih dahulu."
        >
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setUnlinkModalOpen(false)}
              className="rounded-xl text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleRequestUnlink}
              isLoading={isUnlinking}
              className="rounded-xl text-xs font-bold"
            >
              Ajukan Putuskan
            </Button>
          </div>
        </Modal>
      </div>
  );
}
