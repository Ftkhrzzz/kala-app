"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getDateWheelOptions,
  addDateWheelOption,
  toggleDateWheelOption,
  deleteDateWheelOption,
} from "@/services/dateWheel";
import { DateWheelOption } from "@/types/database";
import { Compass, Sparkles, Plus, Trash2, CheckCircle2, RotateCw } from "lucide-react";
import confetti from "canvas-confetti";

export default function DateWheelPage() {
  const { couple } = useAuth();
  const [options, setOptions] = useState<DateWheelOption[]>([]);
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
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const activeOptions = options.filter((o) => o.is_active);

  // Draw wheel on canvas
  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const numSegments = activeOptions.length;
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 10;

    ctx.clearRect(0, 0, width, height);

    if (numSegments === 0) {
      // Empty wheel state
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = "#E2E8F0";
      ctx.fill();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#718096";
      ctx.font = "14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Tambahkan ide kencan", centerX, centerY);
      return;
    }

    const anglePerSegment = (2 * Math.PI) / numSegments;
    const colors = [
      "#6B46C1", // primary
      "#D4C9EC", // secondary
      "#FF7B9C", // accent
      "#9F7AEA", // lavender
      "#F687B3", // pink
      "#B794F4", // soft purple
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
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw text
      ctx.save();
      ctx.rotate(startAngle + anglePerSegment / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = i % 2 === 0 ? "#FFFFFF" : "#2D3748";
      ctx.font = "bold 13px Inter, sans-serif";

      // Truncate text if needed
      const rawText = activeOptions[i].option_text;
      const text = rawText.length > 20 ? rawText.substring(0, 18) + "..." : rawText;
      ctx.fillText(text, radius - 15, 5);
      ctx.restore();
    }

    ctx.restore();

    // Center peg
    ctx.beginPath();
    ctx.arc(centerX, centerY, 18, 0, 2 * Math.PI);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#6B46C1";
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [activeOptions]);

  useEffect(() => {
    drawWheel();
  }, [drawWheel]);

  const handleSpin = () => {
    if (activeOptions.length < 2) {
      toast.error("Tambahkan minimal 2 ide kencan aktif untuk memutar roda.");
      return;
    }
    if (isSpinning) return;

    setIsSpinning(true);

    const spinRotations = 5 + Math.random() * 5; // 5 to 10 full spins
    const spinAngle = spinRotations * 2 * Math.PI;
    const startRotation = rotationRef.current;
    const targetRotation = startRotation + spinAngle;
    const duration = 4000; // 4 seconds
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      rotationRef.current = startRotation + spinAngle * ease;
      drawWheel();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);

        // Calculate winner
        // Arrow is at the top (angle 3*PI/2 in standard coords)
        const numSegments = activeOptions.length;
        const anglePerSegment = (2 * Math.PI) / numSegments;
        const normalizedAngle =
          (2 * Math.PI - (rotationRef.current % (2 * Math.PI))) % (2 * Math.PI);
        // Pointer is at the right or top (let's calibrate for top: 3*PI/2)
        const winningIndex = Math.floor(normalizedAngle / anglePerSegment) % numSegments;
        const chosen = activeOptions[winningIndex];

        setWinner(chosen);
        setWinnerModalOpen(true);
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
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
      setOptions((prev) => [...prev, opt]);
      setNewOptionText("");
      toast.success("Ide kencan ditambahkan ke roda!");
    } catch {
      toast.error("Gagal menambahkan ide.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleOption = async (opt: DateWheelOption) => {
    try {
      await toggleDateWheelOption(opt.id, !opt.is_active);
      setOptions((prev) =>
        prev.map((o) => (o.id === opt.id ? { ...o, is_active: !o.is_active } : o))
      );
    } catch {
      toast.error("Gagal mengubah status ide.");
    }
  };

  const handleDeleteOption = async (id: string) => {
    try {
      await deleteDateWheelOption(id);
      setOptions((prev) => prev.filter((o) => o.id !== id));
      toast.success("Ide kencan dihapus.");
    } catch {
      toast.error("Gagal menghapus.");
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Navigation Tabs for Activities Hub */}
        <div className="flex rounded-xl bg-secondary/30 p-1 max-w-sm mx-auto">
          <Link
            href="/date-wheel"
            className="flex-1 py-1.5 text-center text-xs font-semibold rounded-lg bg-surface text-primary shadow-xs"
          >
            🎡 Roda Kencan
          </Link>
          <Link
            href="/capsule-bucket"
            className="flex-1 py-1.5 text-center text-xs font-medium rounded-lg text-appText-light hover:text-appText"
          >
            💌 Impian & Kapsul
          </Link>
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold text-appText">Interactive Date Wheel</h1>
          <p className="text-sm text-appText-light mt-1">
            Bingung mau kencan ke mana? Putar roda takdir dan nikmati kencan spontan bersama!
          </p>
        </div>

        {/* The Wheel Visual Section */}
        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative">
            {/* Pointer / Arrow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-primary filter drop-shadow-md" />

            <canvas
              ref={canvasRef}
              width={340}
              height={340}
              className="rounded-full shadow-modal bg-surface transition-transform"
            />
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={handleSpin}
            disabled={isSpinning || activeOptions.length < 2}
            className="mt-6 gap-2 text-base px-8 py-3 rounded-full shadow-lg"
          >
            <RotateCw className={`h-5 w-5 ${isSpinning ? "animate-spin" : ""}`} />
            <span>{isSpinning ? "Memutar Roda..." : "Putar Roda Kencan!"}</span>
          </Button>
        </div>

        {/* Options Management Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Compass className="h-4 w-4 text-primary" />
              <span>Daftar Ide Kencan ({activeOptions.length} Aktif)</span>
            </CardTitle>
            <CardDescription>
              Tambah atau nonaktifkan ide kencan sesuka kalian.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add Option Form */}
            <form onSubmit={handleAddOption} className="flex gap-2">
              <Input
                placeholder="Tambah ide kencan baru (mis. Picnic sore di danau)"
                value={newOptionText}
                onChange={(e) => setNewOptionText(e.target.value)}
                required
              />
              <Button type="submit" variant="secondary" isLoading={isAdding} className="shrink-0 gap-1">
                <Plus className="h-4 w-4" />
                <span>Tambah</span>
              </Button>
            </form>

            {/* List */}
            <div className="divide-y divide-border max-h-60 overflow-y-auto">
              {options.map((opt) => (
                <div
                  key={opt.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={opt.is_active}
                      onChange={() => handleToggleOption(opt)}
                      className="accent-primary h-4 w-4 rounded"
                    />
                    <span
                      className={
                        opt.is_active ? "text-appText" : "text-appText-light line-through"
                      }
                    >
                      {opt.option_text}
                    </span>
                  </label>
                  <button
                    onClick={() => handleDeleteOption(opt.id)}
                    className="text-appText-light hover:text-status-error p-1 transition-colors"
                    aria-label="Hapus ide"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Winner Result Modal */}
        <Modal
          isOpen={winnerModalOpen}
          onClose={() => setWinnerModalOpen(false)}
          title="Kencan Hari Ini Terpilih!"
        >
          {winner && (
            <div className="text-center py-4 space-y-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <Sparkles className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-appText px-4">
                &ldquo;{winner.option_text}&rdquo;
              </h3>
              <p className="text-sm text-appText-light">
                Selamat menikmati kencan manis bersama pasangan tercinta!
              </p>
              <Button
                variant="primary"
                onClick={() => setWinnerModalOpen(false)}
                className="mt-2 w-full"
              >
                Siap Meluncur!
              </Button>
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}

