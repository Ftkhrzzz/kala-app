"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getDateWheelOptions,
  addDateWheelOption,
  toggleDateWheelOption,
  deleteDateWheelOption,
} from "@/services/dateWheel";
import { DateWheelOption } from "@/types/database";
import {
  Plus,
  Trash2,
  Check,
  ChevronLeft,
} from "lucide-react";
import confetti from "canvas-confetti";
import { getCached, setCached, wheelCacheKey } from "@/lib/appCache";

export default function DateWheelPage() {
  const { couple, partnerDisplayName } = useAuth();
  const [options, setOptions] = useState<DateWheelOption[]>(() =>
    couple?.id ? (getCached<DateWheelOption[]>(wheelCacheKey(couple.id)) ?? []) : []
  );
  const [newOptionText, setNewOptionText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winnerModalOpen, setWinnerModalOpen] = useState(false);
  const [winner, setWinner] = useState<DateWheelOption | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const toast = useToast();

  const loadOptions = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const opts = await getDateWheelOptions(couple.id);
      setOptions(opts);
      setCached(wheelCacheKey(couple.id), opts);
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadOptions();
    window.addEventListener("kala_wheel_updated", loadOptions);
    return () => window.removeEventListener("kala_wheel_updated", loadOptions);
  }, [loadOptions]);

  const activeOptions = options.filter((o) => o.is_active);

  // Draw wheel on canvas with High-DPI support & Modern styling
  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const displaySize = 310;

    // Scale canvas buffer for crisp high-DPI rendering
    if (canvas.width !== displaySize * dpr) {
      canvas.width = displaySize * dpr;
      canvas.height = displaySize * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const width = displaySize;
    const height = displaySize;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 14;

    ctx.clearRect(0, 0, width, height);

    const numSegments = activeOptions.length;

    // Outer Bezel / Rim
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, 2 * Math.PI);
    ctx.fillStyle = "#F8FAFC";
    ctx.fill();
    ctx.strokeStyle = "#E2E8F0";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Decorative bulb dots on outer rim
    const totalDots = 16;
    for (let d = 0; d < totalDots; d++) {
      const dotAngle = (d * 2 * Math.PI) / totalDots;
      const dotX = centerX + (radius + 5) * Math.cos(dotAngle);
      const dotY = centerY + (radius + 5) * Math.sin(dotAngle);
      ctx.beginPath();
      ctx.arc(dotX, dotY, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = d % 2 === 0 ? "#F43F5E" : "#8B5CF6";
      ctx.fill();
    }

    if (numSegments === 0) {
      // Empty wheel state
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = "#F1F5F9";
      ctx.fill();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#64748B";
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Tambahkan ide kencan!", centerX, centerY);
      ctx.restore();
      return;
    }

    const anglePerSegment = (2 * Math.PI) / numSegments;
    const colors = [
      "#8B5CF6", // Violet
      "#FB7185", // Soft Rose
      "#38BDF8", // Sky Blue
      "#FBBF24", // Warm Amber
      "#34D399", // Emerald
      "#F43F5E", // Rose Red
      "#818CF8", // Indigo
      "#F472B6", // Pink
    ];

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotationRef.current);

    for (let i = 0; i < numSegments; i++) {
      const startAngle = i * anglePerSegment;
      const endAngle = startAngle + anglePerSegment;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Draw text
      ctx.save();
      const midAngle = startAngle + anglePerSegment / 2;
      ctx.rotate(midAngle);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 11.5px system-ui, sans-serif";
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = 3;

      const rawText = activeOptions[i].option_text;
      const maxLen = numSegments > 8 ? 12 : numSegments > 5 ? 16 : 22;
      const text = rawText.length > maxLen ? rawText.substring(0, maxLen - 2) + ".." : rawText;
      ctx.fillText(text, radius - 16, 0);
      ctx.restore();
    }

    ctx.restore(); // restore wheel rotation

    // Center Hub (KALA peg)
    ctx.beginPath();
    ctx.arc(centerX, centerY, 24, 0, 2 * Math.PI);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#EDE9FE";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 18, 0, 2 * Math.PI);
    const grad = ctx.createLinearGradient(centerX - 18, centerY - 18, centerX + 18, centerY + 18);
    grad.addColorStop(0, "#8B5CF6");
    grad.addColorStop(1, "#EC4899");
    ctx.fillStyle = grad;
    ctx.fill();

    // Center white dot
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.restore(); // restore dpr scale
  }, [activeOptions]);

  useEffect(() => {
    drawWheel();
  }, [drawWheel]);

  const handleSpin = () => {
    if (activeOptions.length < 2) {
      toast.error("Tambahkan minimal 2 ide aktif untuk memutar wheel.");
      return;
    }
    if (isSpinning) return;

    setIsSpinning(true);

    const spinRotations = 6 + Math.random() * 4; // 6 to 10 full spins
    const spinAngle = spinRotations * 2 * Math.PI;
    const startRotation = rotationRef.current;
    const duration = 4200; // 4.2 seconds
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Smooth quintic ease out
      const ease = 1 - Math.pow(1 - progress, 4);
      rotationRef.current = startRotation + spinAngle * ease;
      drawWheel();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);

        // Precise winner calculation for pointer at 12 o'clock (1.5 * PI)
        const numSegments = activeOptions.length;
        const anglePerSegment = (2 * Math.PI) / numSegments;
        const pointerAngle = 1.5 * Math.PI;
        let relativeAngle =
          (pointerAngle - (rotationRef.current % (2 * Math.PI))) % (2 * Math.PI);
        if (relativeAngle < 0) relativeAngle += 2 * Math.PI;

        const winningIndex = Math.floor(relativeAngle / anglePerSegment) % numSegments;
        const chosen = activeOptions[winningIndex];

        setWinner(chosen);
        setWinnerModalOpen(true);
        confetti({
          particleCount: 100,
          spread: 75,
          origin: { y: 0.6 },
          colors: ["#8B5CF6", "#EC4899", "#FB7185", "#38BDF8", "#FBBF24"],
        });
      }
    };

    requestAnimationFrame(animate);
  };

  const handleAddOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptionText.trim() || !couple?.id) return;

    setIsAdding(true);
    try {
      const opt = await addDateWheelOption(couple.id, newOptionText);
      setOptions((prev) => {
        const next = [...prev, opt];
        setCached(wheelCacheKey(couple.id), next);
        return next;
      });
      setNewOptionText("");
    } catch {
      toast.error("Gagal menambahkan ide.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleOption = async (opt: DateWheelOption) => {
    try {
      await toggleDateWheelOption(opt.id, !opt.is_active);
      setOptions((prev) => {
        const next = prev.map((o) =>
          o.id === opt.id ? { ...o, is_active: !o.is_active } : o
        );
        if (couple?.id) setCached(wheelCacheKey(couple.id), next);
        return next;
      });
    } catch {
      toast.error("Gagal mengubah status ide.");
    }
  };

  const handleDeleteOption = async (id: string) => {
    try {
      await deleteDateWheelOption(id);
      setOptions((prev) => {
        const next = prev.filter((o) => o.id !== id);
        if (couple?.id) setCached(wheelCacheKey(couple.id), next);
        return next;
      });
    } catch {
      toast.error("Gagal menghapus.");
    }
  };

  return (
      <div className="max-w-md mx-auto space-y-4 pb-8">
        {/* Header - Simple & Clean */}
        <div className="flex items-center gap-2 px-1">
          <Link
            href="/features"
            className="p-2 -ml-2 rounded-full text-appText-light hover:text-appText hover:bg-surface/80 active:scale-95 transition-all"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-appText">
            Spin Wheel
          </h1>
        </div>

        {/* The Wheel Visual Section */}
        <div className="flex flex-col items-center justify-center py-2">
          <div
            onClick={() => {
              if (!isSpinning && activeOptions.length >= 2) handleSpin();
            }}
            className="relative cursor-pointer select-none active:scale-[0.98] transition-transform p-1 rounded-full"
            title="Sentuh roda untuk memutar"
          >
            {/* Pointer / Arrow at 12 o'clock */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none filter drop-shadow-md">
              <svg width="20" height="24" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 24L0 0H20L10 24Z" fill="#F43F5E" />
              </svg>
            </div>

            {/* Canvas */}
            <canvas
              ref={canvasRef}
              style={{ width: "min(310px, 82vw)", height: "min(310px, 82vw)" }}
              className="rounded-full shadow-lg bg-surface transition-transform"
            />
          </div>

          {/* Action Spin Button */}
          <Button
            variant="primary"
            size="lg"
            onClick={handleSpin}
            disabled={isSpinning || activeOptions.length < 2}
            className="mt-4 text-sm px-8 py-2.5 rounded-full bg-gradient-to-r from-primary via-purple-600 to-pink-500 text-white shadow-md hover:shadow-lg active:scale-95 transition-all"
          >
            Putar Roda
          </Button>
        </div>

        {/* Date Ideas Management Card */}
        <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-xs text-appText">
              Daftar Ide ({activeOptions.length} Aktif)
            </h2>
          </div>

          {/* Add Option Form */}
          <form onSubmit={handleAddOption} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Tulis ide..."
              value={newOptionText}
              onChange={(e) => setNewOptionText(e.target.value)}
              className="flex-1 min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-appText placeholder:text-appText-muted/70 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isAdding || !newOptionText.trim()}
              className="shrink-0 gap-1 rounded-xl px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </Button>
          </form>

          {/* Ideas List */}
          <div className="space-y-1.5 pt-1 max-h-64 overflow-y-auto pr-1">
            {options.length === 0 ? (
              <p className="text-xs text-appText-muted text-center py-4 italic">
                Belum ada ide kencan.
              </p>
            ) : (
              options.map((opt) => (
                <div
                  key={opt.id}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-all text-xs ${opt.is_active
                    ? "bg-surface/90 border-border/70 shadow-2xs"
                    : "bg-surface/30 border-border/40 opacity-50"
                    }`}
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleOption(opt)}
                      className={`h-4.5 w-4.5 rounded-md flex items-center justify-center transition-colors shrink-0 ${opt.is_active
                        ? "bg-primary text-white"
                        : "border border-border/80 bg-surface text-transparent"
                        }`}
                      title={opt.is_active ? "Nonaktifkan" : "Aktifkan"}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </button>
                    <span
                      className={`break-words leading-relaxed ${opt.is_active
                        ? "text-appText font-medium"
                        : "text-appText-light line-through"
                        }`}
                    >
                      {opt.option_text}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteOption(opt.id)}
                    className="p-1 rounded-lg text-appText-muted hover:text-status-error hover:bg-status-error/10 transition-colors shrink-0"
                    title="Hapus ide"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Winner Result Modal */}
        <Modal
          isOpen={winnerModalOpen}
          onClose={() => setWinnerModalOpen(false)}
          title="Pilihan Terpilih"
        >
          {winner && (
            <div className="text-center py-2 space-y-4">
              <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80 shadow-2xs">
                <h3 className="text-base sm:text-lg font-bold text-appText">
                  &ldquo;{winner.option_text}&rdquo;
                </h3>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setWinnerModalOpen(false);
                    setTimeout(() => handleSpin(), 300);
                  }}
                  className="flex-1 rounded-xl text-xs"
                >
                  Putar Lagi
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setWinnerModalOpen(false)}
                  className="flex-1 rounded-xl text-xs bg-gradient-to-r from-primary to-accent"
                >
                  Selesai
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
  );
}
