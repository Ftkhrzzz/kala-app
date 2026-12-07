"use client";

import React, { useState, useRef, useEffect } from "react";
import { useToast } from "@/components/ui/Toast";
import { useCustomization } from "@/context/CustomizationContext";
import {
  PRESET_THEMES,
  generateThemeFromHex,
} from "@/lib/customizationDefaults";
import { AppBrandIcon } from "@/components/shared/AppBrandIcon";
import { AppThemeColor } from "@/types/customization";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  Check,
  RotateCcw,
  Upload,
  Plus,
  Sun,
  Moon,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Sparkles,
} from "lucide-react";
import {
  analyzeCanvasTheme,
  analyzeImageDataUrl,
} from "@/lib/colorExtractor";
import {
  uploadToCloudinary,
  isCloudinaryUrl,
  deleteFromCloudinary,
} from "@/lib/cloudinary";

const CANVAS_SIZE = 280;
const CIRCLE_RADIUS = 100;

interface LogoCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (dataUrl: string, file: File) => void;
}

const LogoCropModal: React.FC<LogoCropModalProps> = ({
  isOpen,
  imageSrc,
  isSaving = false,
  onClose,
  onSave,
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
    ctx.restore();
  }, [imgElement, zoom, pan]);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // silent
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    setZoom((prev) => Math.min(3, Math.max(1, prev + delta)));
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSave = () => {
    if (!imgElement) return;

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

    const cropCenterInImgX = w / 2 - clampedPanX;
    const cropCenterInImgY = h / 2 - clampedPanY;

    const sx = Math.max(0, (cropCenterInImgX - CIRCLE_RADIUS) / scale);
    const sy = Math.max(0, (cropCenterInImgY - CIRCLE_RADIUS) / scale);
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

    const dataUrl = exportCanvas.toDataURL("image/png");
    exportCanvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `app-logo-${Date.now()}.png`, { type: "image/png" });
      onSave(dataUrl, file);
    }, "image/png");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Sesuaikan Logo Aplikasi"
      description="Geser dan atur perbesaran foto agar pas di lingkaran logo."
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
            Simpan Logo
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
            className="w-[260px] h-[260px] rounded-2xl cursor-grab active:cursor-grabbing touch-none select-none shadow-md border border-border/80 bg-neutral-950"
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

export const ThemeCustomizationCard: React.FC<{ embedded?: boolean }> = () => {
  const {
    customization,
    updateCustomization,
    setAppName,
    setAppLogo,
    setThemeColor,
    setBgMode,
    resetToDefault,
  } = useCustomization();

  const toast = useToast();
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const [nameInput, setNameInput] = useState(customization.appName);
  const [customColorHex, setCustomColorHex] = useState(
    customization.themeColor.isCustom ? customization.themeColor.primary : "#6B46C1"
  );

  // Logo Crop Modal States
  const [isLogoCropOpen, setIsLogoCropOpen] = useState(false);
  const [logoCropImageSrc, setLogoCropImageSrc] = useState<string | null>(null);
  const [isSavingLogo, setIsSavingLogo] = useState(false);

  useEffect(() => {
    setNameInput(customization.appName);
  }, [customization.appName]);

  const handleNameSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = nameInput.trim() || "Kala";
    setAppName(trimmed);
  };

  const handleSelectThemeColor = (theme: AppThemeColor) => {
    setThemeColor(theme);
  };

  const handleCustomColorChange = (hex: string) => {
    setCustomColorHex(hex);
    const customTheme = generateThemeFromHex(hex, "Warna Kustom");
    setThemeColor(customTheme);
  };

  // When user selects a file for logo apk -> open adjustment modal
  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Harap pilih file gambar (JPG, PNG, WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLogoCropImageSrc(reader.result as string);
      setIsLogoCropOpen(true);
    };
    reader.onerror = () => {
      toast.error("Gagal membaca file gambar.");
    };
    reader.readAsDataURL(file);
  };

  const handleCancelLogoCrop = () => {
    setIsLogoCropOpen(false);
    setLogoCropImageSrc(null);
    if (logoFileInputRef.current) logoFileInputRef.current.value = "";
  };

  const handleSaveCroppedLogo = async (dataUrl: string, file: File) => {
    setIsSavingLogo(true);
    const oldLogoUrl =
      customization.logo.type === "image" ? customization.logo.value : null;
    try {
      let finalLogoValue = dataUrl;
      try {
        const uploaded = await uploadToCloudinary(file, "kala/app-logos");
        if (uploaded.configured && uploaded.url) {
          finalLogoValue = uploaded.url;
        }
      } catch {
        // Fallback ke dataUrl lokal jika upload gagal
      }
      setAppLogo({ type: "image", value: finalLogoValue });
      if (oldLogoUrl && oldLogoUrl !== finalLogoValue && isCloudinaryUrl(oldLogoUrl)) {
        void deleteFromCloudinary(oldLogoUrl);
      }
      handleCancelLogoCrop();
      toast.success("Logo aplikasi & ikon web diperbarui!");
    } finally {
      setIsSavingLogo(false);
    }
  };

  // Background Wallpaper Upload
  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Harap pilih file gambar untuk latar belakang.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        // Resize wallpaper to max 1080px to keep localStorage light & fast
        const maxDim = 1080;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/webp", 0.82);

        // Ekstraksi warna dominan & deteksi kecerahan foto latar otomatis
        const { isDark, dominantHex } = analyzeCanvasTheme(canvas);
        const autoTheme = generateThemeFromHex(dominantHex, "Warna Foto Latar");

        // Upload wallpaper ke Cloudinary agar ringan dan tersinkron di semua perangkat
        let finalBgUrl = dataUrl;
        try {
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/webp", 0.85)
          );
          if (blob) {
            const wallFile = new File([blob], `wallpaper-${Date.now()}.webp`, {
              type: "image/webp",
            });
            const uploaded = await uploadToCloudinary(wallFile, "kala/wallpapers");
            if (uploaded.configured && uploaded.url) {
              finalBgUrl = uploaded.url;
            }
          }
        } catch {
          // Fallback ke dataUrl lokal jika upload gagal
        }

        const oldBgUrl = customization.customBgImage;
        updateCustomization({
          themeColor: autoTheme,
          bgMode: "image",
          customBgImage: finalBgUrl,
          isWallpaperDark: isDark,
        });
        if (oldBgUrl && oldBgUrl !== finalBgUrl && isCloudinaryUrl(oldBgUrl)) {
          void deleteFromCloudinary(oldBgUrl);
        }
        toast.success("Wallpaper dipasang & tersinkron ke akun.");
        if (bgFileInputRef.current) bgFileInputRef.current.value = "";
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleAutoTuneTheme = async () => {
    if (!customization.customBgImage) return;
    try {
      const { isDark, dominantHex } = await analyzeImageDataUrl(customization.customBgImage);
      const autoTheme = generateThemeFromHex(dominantHex, "Warna Foto Latar");
      updateCustomization({
        isWallpaperDark: isDark,
        themeColor: autoTheme,
      });
      toast.success("Warna desain & kontras berhasil diselaraskan.");
    } catch {
      toast.error("Gagal menyelaraskan warna otomatis.");
    }
  };

  const handleReset = () => {
    if (confirm("Kembalikan tema ke tampilan awal Kala?")) {
      if (customization.logo.type === "image" && isCloudinaryUrl(customization.logo.value)) {
        void deleteFromCloudinary(customization.logo.value);
      }
      if (customization.customBgImage && isCloudinaryUrl(customization.customBgImage)) {
        void deleteFromCloudinary(customization.customBgImage);
      }
      resetToDefault();
      setNameInput("Kala");
      toast.success("Tema kembali ke bawaan");
    }
  };

  return (
    <div className="space-y-4 pt-1">
      {/* 1. Warna Utama (Strictly 1 Single Row) */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-appText">Warna Utama</label>
        <div className="flex items-center justify-between gap-1 w-full overflow-x-auto no-scrollbar py-0.5">
          {PRESET_THEMES.map((theme) => {
            const isSelected =
              !customization.themeColor.isCustom &&
              customization.themeColor.id === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectThemeColor(theme)}
                title={theme.name}
                className="relative h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer shadow-xs shrink-0"
                style={{ backgroundColor: theme.primary }}
              >
                {isSelected && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
              </button>
            );
          })}

          {/* Custom Color Dot */}
          <label
            title="Pilih warna kustom"
            className={`relative h-8 w-8 sm:h-9 sm:w-9 rounded-full border-2 border-dashed flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 bg-surface shrink-0 ${
              customization.themeColor.isCustom
                ? "border-primary ring-2 ring-primary/30"
                : "border-border hover:border-primary"
            }`}
          >
            <input
              type="color"
              value={customColorHex}
              onChange={(e) => handleCustomColorChange(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <Plus className="h-3.5 w-3.5 text-appText-light" />
          </label>
        </div>
      </div>

      {/* 2. Nama Aplikasi */}
      <div className="space-y-1.5 pt-1">
        <label className="text-xs font-semibold text-appText">Nama Aplikasi</label>
        <form onSubmit={handleNameSave} className="flex gap-2">
          <input
            type="text"
            maxLength={20}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onBlur={() => handleNameSave()}
            placeholder="Contoh: Kala"
            className="flex-1 min-w-0 bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-1.5 text-xs text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-hover active:scale-95 transition-all cursor-pointer"
          >
            Simpan
          </button>
        </form>
      </div>

      {/* 3. Logo Aplikasi (Hanya Upload Foto dengan Popup Sesuaikan) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-appText">Logo Aplikasi</label>
          {customization.logo.type === "image" && (
            <button
              type="button"
              onClick={() => {
                if (isCloudinaryUrl(customization.logo.value)) {
                  void deleteFromCloudinary(customization.logo.value);
                }
                setAppLogo({ type: "preset", value: "heart-handshake" });
              }}
              className="text-[10px] text-appText-light hover:text-status-danger transition-colors cursor-pointer"
            >
              Hapus foto
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface border border-border/80 shadow-2xs">
          <div className="relative w-14 h-14 min-w-[56px] min-h-[56px] max-w-[56px] max-h-[56px] rounded-2xl overflow-hidden border border-border/80 bg-primary/10 flex items-center justify-center shrink-0 shadow-2xs">
            {customization.logo.type === "image" && customization.logo.value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={customization.logo.value}
                alt="Logo Aplikasi"
                className="w-full h-full object-cover"
              />
            ) : (
              <AppBrandIcon
                logo={customization.logo}
                className="w-full h-full rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white"
                iconClassName="h-6 w-6"
              />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-appText">
              {customization.logo.type === "image" ? "Foto Logo Terpasang" : "Foto Logo Kustom"}
            </p>
            <p className="text-[11px] text-appText-light mt-0.5 truncate">
              Pilih foto favorit dan sesuaikan posisinya
            </p>
          </div>

          <button
            type="button"
            onClick={() => logoFileInputRef.current?.click()}
            className="px-3 py-2 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary-hover active:scale-95 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{customization.logo.type === "image" ? "Ganti" : "Upload"}</span>
          </button>

          <input
            ref={logoFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoFileSelect}
            className="hidden"
          />
        </div>
        <p className="text-[10px] text-appText-light px-1 leading-relaxed">
          Ikon & nama app di layar HP ikut berubah saat dipasang (Install App). Jika sudah terpasang di HP, hapus lalu pasang ulang setelah ganti logo.
        </p>
      </div>

      {/* 4. Latar (Light Mode, Dark Mode, & Foto Wallpaper) */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-appText">Latar</label>
          {customization.bgMode === "image" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoTuneTheme}
                className="text-[10px] text-primary font-medium hover:underline flex items-center gap-1 cursor-pointer"
                title="Sesuaikan warna tema dan kontras otomatis mengikuti foto latar"
              >
                <Sparkles className="h-3 w-3" />
                <span>Selaraskan</span>
              </button>
              <span className="text-[10px] text-appText-light">•</span>
              <button
                type="button"
                onClick={() => bgFileInputRef.current?.click()}
                className="text-[10px] text-appText-light hover:text-appText transition-colors cursor-pointer"
              >
                Ganti
              </button>
              <span className="text-[10px] text-appText-light">•</span>
              <button
                type="button"
                onClick={() => {
                  if (customization.customBgImage && isCloudinaryUrl(customization.customBgImage)) {
                    void deleteFromCloudinary(customization.customBgImage);
                  }
                  updateCustomization({ bgMode: "light", customBgImage: "" });
                }}
                className="text-[10px] text-appText-light hover:text-status-danger transition-colors cursor-pointer"
              >
                Hapus
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* 1. Light Mode */}
          <button
            type="button"
            onClick={() => {
              setBgMode("light");
            }}
            className={`py-2.5 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
              customization.bgMode === "light" || customization.bgMode === "default" || customization.bgMode === "warm" || customization.bgMode === "blush"
                ? "border-primary bg-primary/10 ring-1 ring-primary text-primary font-bold shadow-2xs"
                : "border-border/80 bg-surface hover:bg-surface-muted text-appText-light hover:text-appText"
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <span className="text-xs font-medium leading-tight">Light</span>
          </button>

          {/* 2. Dark Mode */}
          <button
            type="button"
            onClick={() => {
              setBgMode("dark");
            }}
            className={`py-2.5 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
              customization.bgMode === "dark"
                ? "border-primary bg-primary/10 ring-1 ring-primary text-primary font-bold shadow-2xs"
                : "border-border/80 bg-surface hover:bg-surface-muted text-appText-light hover:text-appText"
            }`}
          >
            <Moon className="h-5 w-5 text-indigo-500" />
            <span className="text-xs font-medium leading-tight">Dark</span>
          </button>

          {/* 3. Foto Wallpaper */}
          <button
            type="button"
            onClick={() => {
              if (customization.customBgImage) {
                setBgMode("image");
              } else {
                bgFileInputRef.current?.click();
              }
            }}
            title={customization.customBgImage ? "Gunakan foto wallpaper" : "Pilih foto wallpaper"}
            className={`py-2.5 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer text-center ${
              customization.bgMode === "image"
                ? "border-primary bg-primary/10 ring-1 ring-primary text-primary font-bold shadow-2xs"
                : "border-border/80 bg-surface hover:bg-surface-muted text-appText-light hover:text-appText"
            }`}
          >
            <ImageIcon className="h-5 w-5 text-rose-500" />
            <span className="text-xs font-medium leading-tight">
              {customization.customBgImage ? "Wallpaper" : "Upload"}
            </span>
          </button>
          <input
            ref={bgFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleBgImageUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* 5. Reset Button */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-1 text-[11px] text-appText-light hover:text-appText transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset ke default</span>
        </button>
      </div>

      {/* Modal Popup Sesuaikan Logo Aplikasi */}
      <LogoCropModal
        isOpen={isLogoCropOpen}
        imageSrc={logoCropImageSrc}
        isSaving={isSavingLogo}
        onClose={handleCancelLogoCrop}
        onSave={handleSaveCroppedLogo}
      />
    </div>
  );
};
