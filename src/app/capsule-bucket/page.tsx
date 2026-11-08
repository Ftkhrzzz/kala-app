"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getBucketList,
  addBucketItem,
  toggleBucketItem,
  deleteBucketItem,
  getTimeCapsules,
  createTimeCapsule,
  revealTimeCapsule,
} from "@/services/plans";
import { BucketListItem, TimeCapsule } from "@/types/database";
import { formatDateIndo } from "@/lib/utils";
import {
  Sparkles,
  CheckSquare,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Calendar,
  Hourglass,
  CheckCircle2,
} from "lucide-react";
import confetti from "canvas-confetti";

export default function CapsuleBucketPage() {
  const { couple, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<"bucket" | "capsule">("bucket");

  // Bucket List State
  const [bucketItems, setBucketItems] = useState<BucketListItem[]>([]);
  const [newBucketText, setNewBucketText] = useState("");
  const [isAddingBucket, setIsAddingBucket] = useState(false);

  // Time Capsule State
  const [capsules, setCapsules] = useState<TimeCapsule[]>([]);
  const [capsuleModalOpen, setCapsuleModalOpen] = useState(false);
  const [capsuleTitle, setCapsuleTitle] = useState("");
  const [capsuleContent, setCapsuleContent] = useState("");
  const [revealDate, setRevealDate] = useState("");
  const [isCreatingCapsule, setIsCreatingCapsule] = useState(false);

  // View capsule modal
  const [viewingCapsule, setViewingCapsule] = useState<TimeCapsule | null>(null);

  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const bItems = await getBucketList(couple.id);
      setBucketItems(bItems);

      const tCapsules = await getTimeCapsules(couple.id);
      setCapsules(tCapsules);
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBucketText.trim() || !couple?.id) return;

    setIsAddingBucket(true);
    try {
      const item = await addBucketItem(couple.id, newBucketText);
      setBucketItems((prev) => [item, ...prev]);
      setNewBucketText("");
      toast.success("Impian baru ditambahkan ke Bucket List!");
    } catch {
      toast.error("Gagal menambahkan impian.");
    } finally {
      setIsAddingBucket(false);
    }
  };

  const handleToggleBucket = async (item: BucketListItem) => {
    const nextStatus = !item.is_completed;
    try {
      await toggleBucketItem(item.id, nextStatus);
      setBucketItems((prev) =>
        prev.map((b) => (b.id === item.id ? { ...b, is_completed: nextStatus } : b))
      );
      if (nextStatus) {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
        });
        toast.success("Selamat! Satu impian bersama telah terwujud 🎉");
      }
    } catch {
      toast.error("Gagal memperbarui status.");
    }
  };

  const handleDeleteBucket = async (id: string) => {
    try {
      await deleteBucketItem(id);
      setBucketItems((prev) => prev.filter((b) => b.id !== id));
      toast.success("Item impian dihapus.");
    } catch {
      toast.error("Gagal menghapus.");
    }
  };

  const handleCreateCapsule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsuleTitle.trim() || !capsuleContent.trim() || !revealDate || !couple?.id) {
      toast.error("Harap isi semua kolom kapsul waktu.");
      return;
    }

    setIsCreatingCapsule(true);
    try {
      const cap = await createTimeCapsule(couple.id, capsuleTitle, capsuleContent, revealDate);
      setCapsules((prev) => [...prev, cap]);
      setCapsuleModalOpen(false);
      setCapsuleTitle("");
      setCapsuleContent("");
      setRevealDate("");
      toast.success("Kapsul waktu berhasil disegel dan disimpan!");
    } catch {
      toast.error("Gagal menyegel kapsul waktu.");
    } finally {
      setIsCreatingCapsule(false);
    }
  };

  const handleOpenCapsule = async (cap: TimeCapsule) => {
    const canOpen = new Date(cap.reveal_date) <= new Date() || cap.is_revealed || cap.creator_id === profile?.id;
    if (!canOpen) {
      toast.error(`Kapsul waktu ini masih terkunci hingga ${formatDateIndo(cap.reveal_date)}.`);
      return;
    }

    if (!cap.is_revealed) {
      await revealTimeCapsule(cap.id);
      setCapsules((prev) =>
        prev.map((c) => (c.id === cap.id ? { ...c, is_revealed: true } : c))
      );
    }
    setViewingCapsule(cap);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Navigation Tabs for Activities Hub */}
        <div className="flex rounded-xl bg-secondary/30 p-1 max-w-sm mx-auto">
          <Link
            href="/date-wheel"
            className="flex-1 py-1.5 text-center text-xs font-medium rounded-lg text-appText-light hover:text-appText"
          >
            🎡 Roda Kencan
          </Link>
          <Link
            href="/capsule-bucket"
            className="flex-1 py-1.5 text-center text-xs font-semibold rounded-lg bg-surface text-primary shadow-xs"
          >
            💌 Impian & Kapsul
          </Link>
        </div>

        {/* Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-appText">Rencana & Impian Masa Depan</h1>
            <p className="text-sm text-appText-light">
              Bangun mimpi bersama dan segel pesan cinta untuk dibuka di masa depan.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-surface border border-border self-start">
            <button
              onClick={() => setActiveTab("bucket")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "bucket"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>Bucket List ({bucketItems.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("capsule")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "capsule"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              <Hourglass className="h-3.5 w-3.5" />
              <span>Time Capsule ({capsules.length})</span>
            </button>
          </div>
        </div>

        {activeTab === "bucket" ? (
          /* Bucket List Tab */
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span>Daftar Impian Berdua</span>
                </CardTitle>
                <CardDescription>
                  Tuliskan semua destinasi, pencapaian, dan cita-cita yang ingin kalian wujudkan bersama.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddBucket} className="flex gap-2">
                  <Input
                    placeholder="Contoh: Umrah / liburan impian berdua, beli rumah pertama..."
                    value={newBucketText}
                    onChange={(e) => setNewBucketText(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="primary" isLoading={isAddingBucket} className="shrink-0 gap-1">
                    <Plus className="h-4 w-4" />
                    <span>Tambah</span>
                  </Button>
                </form>

                {bucketItems.length === 0 ? (
                  <p className="text-center py-8 text-xs text-appText-light">
                    Belum ada impian yang ditambahkan. Mulai tulis impian pertama kalian di atas!
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {bucketItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.is_completed}
                            onChange={() => handleToggleBucket(item)}
                            className="accent-primary h-4 w-4 mt-0.5 rounded cursor-pointer"
                          />
                          <div>
                            <p
                              className={
                                item.is_completed
                                  ? "text-appText-light line-through font-normal"
                                  : "text-appText font-medium"
                              }
                            >
                              {item.item_text}
                            </p>
                            {item.is_completed && item.completed_at && (
                              <p className="text-[11px] text-status-success flex items-center gap-1 mt-0.5">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Terwujud pada {formatDateIndo(item.completed_at)}</span>
                              </p>
                            )}
                          </div>
                        </label>
                        <button
                          onClick={() => handleDeleteBucket(item.id)}
                          className="text-appText-light hover:text-status-error p-1 transition-colors"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Time Capsule Tab */
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-xs text-appText-light">
                Surat dan prediksi rahasia yang terkunci rapat hingga tanggal pembukaan tiba.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setCapsuleModalOpen(true)}
                className="gap-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Kapsul Baru</span>
              </Button>
            </div>

            {capsules.length === 0 ? (
              <div className="text-center py-16 px-4 rounded-xl border border-dashed border-border bg-surface/50">
                <Hourglass className="h-10 w-10 text-primary mx-auto mb-2 opacity-70" />
                <h3 className="font-semibold text-appText">Belum Ada Kapsul Waktu</h3>
                <p className="text-xs text-appText-light mt-1 max-w-sm mx-auto">
                  Tulis surat cinta untuk hari anniversary tahun depan, pesan penyemangat, atau prediksi lucu masa depan.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCapsuleModalOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Segel Kapsul Pertama</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {capsules.map((cap) => {
                  const isLocked = new Date(cap.reveal_date) > new Date() && !cap.is_revealed;
                  return (
                    <Card
                      key={cap.id}
                      variant="interactive"
                      onClick={() => handleOpenCapsule(cap)}
                      className={`relative overflow-hidden transition-all ${
                        isLocked ? "bg-surface" : "border-primary/40 bg-primary/5"
                      }`}
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isLocked
                                ? "bg-secondary/30 text-appText-light"
                                : "bg-status-success/20 text-status-success"
                            }`}
                          >
                            {isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                            <span>{isLocked ? "Terkunci Rapat" : "Siap Dibaca"}</span>
                          </span>
                          <span className="text-[11px] text-appText-light flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>Buka: {formatDateIndo(cap.reveal_date)}</span>
                          </span>
                        </div>
                        <CardTitle className="text-base mt-2">{cap.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-appText-light line-clamp-2">
                          {isLocked
                            ? "Pesan ini terenkripsi dan disegel. Klik untuk melihat informasi pembukaan."
                            : cap.content}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal: Create Time Capsule */}
        <Modal
          isOpen={capsuleModalOpen}
          onClose={() => setCapsuleModalOpen(false)}
          title="Segel Kapsul Waktu Baru"
          description="Tulis pesan rahasia dan tentukan tanggal di masa depan kapan pesan ini boleh dibuka bersama."
        >
          <form onSubmit={handleCreateCapsule} className="space-y-4">
            <Input
              label="Judul Kapsul"
              placeholder="Contoh: Pesan untuk Anniversary ke-6 Kita"
              value={capsuleTitle}
              onChange={(e) => setCapsuleTitle(e.target.value)}
              required
            />
            <Input
              label="Tanggal Pembukaan"
              type="date"
              value={revealDate}
              onChange={(e) => setRevealDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              required
            />
            <div>
              <label className="text-xs font-medium text-appText-light block mb-1">
                Isi Surat / Pesan Rahasia
              </label>
              <textarea
                rows={5}
                value={capsuleContent}
                onChange={(e) => setCapsuleContent(e.target.value)}
                placeholder="Tuliskan harapan, perasaan, atau pesan cintamu di sini..."
                required
                className="w-full rounded-md border border-border p-3 text-sm text-appText focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCapsuleModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isCreatingCapsule}
              >
                Segel Kapsul Waktu
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal: View Capsule Message */}
        <Modal
          isOpen={!!viewingCapsule}
          onClose={() => setViewingCapsule(null)}
          title={viewingCapsule?.title || "Kapsul Waktu"}
        >
          {viewingCapsule && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between text-xs text-appText-light border-b border-border pb-2">
                <span>Disegel pada: {formatDateIndo(viewingCapsule.created_at)}</span>
                <span className="font-semibold text-primary">
                  Tanggal Buka: {formatDateIndo(viewingCapsule.reveal_date)}
                </span>
              </div>
              <p className="text-sm text-appText whitespace-pre-wrap bg-surface p-4 rounded-lg border border-border leading-relaxed font-serif">
                {viewingCapsule.content}
              </p>
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setViewingCapsule(null)}
                >
                  Tutup Pesan
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}

