"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  getBucketList,
  addBucketItem,
  toggleBucketItem,
  deleteBucketItem,
} from "@/services/plans";
import { BucketListItem } from "@/types/database";
import {
  Plus,
  Trash2,
  Check,
  ChevronLeft,
} from "lucide-react";
import confetti from "canvas-confetti";
import { playSound } from "@/lib/sound";
import { getCached, setCached, bucketCacheKey } from "@/lib/appCache";

export default function WishlistPage() {
  const { couple } = useAuth();

  const [bucketItems, setBucketItems] = useState<BucketListItem[]>(() =>
    couple?.id ? (getCached<BucketListItem[]>(bucketCacheKey(couple.id)) ?? []) : []
  );
  const [newBucketText, setNewBucketText] = useState("");
  const [isAddingBucket, setIsAddingBucket] = useState(false);
  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const bItems = await getBucketList(couple.id);
      setBucketItems(bItems);
      setCached(bucketCacheKey(couple.id), bItems);
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();
    window.addEventListener("kala_plans_updated", loadData);
    return () => window.removeEventListener("kala_plans_updated", loadData);
  }, [loadData]);

  // Wishlist Handlers
  const handleAddBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBucketText.trim() || !couple?.id) return;

    setIsAddingBucket(true);
    try {
      const item = await addBucketItem(couple.id, newBucketText);
      setBucketItems((prev) => {
        const next = [item, ...prev];
        setCached(bucketCacheKey(couple.id), next);
        return next;
      });
      setNewBucketText("");
    } catch {
      toast.error("Gagal menambahkan wishlist.");
    } finally {
      setIsAddingBucket(false);
    }
  };

  const handleToggleBucket = async (item: BucketListItem) => {
    const nextStatus = !item.is_completed;
    try {
      await toggleBucketItem(item.id, nextStatus);
      setBucketItems((prev) => {
        const next = prev.map((b) =>
          b.id === item.id ? { ...b, is_completed: nextStatus } : b
        );
        if (couple?.id) setCached(bucketCacheKey(couple.id), next);
        return next;
      });
      if (nextStatus) {
        playSound("success");
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#10B981", "#8B5CF6", "#EC4899"],
        });
        toast.success("Satu wishlist terwujud.");
      }
    } catch {
      toast.error("Gagal memperbarui status.");
    }
  };

  const handleDeleteBucket = async (id: string) => {
    try {
      await deleteBucketItem(id);
      setBucketItems((prev) => {
        const next = prev.filter((b) => b.id !== id);
        if (couple?.id) setCached(bucketCacheKey(couple.id), next);
        return next;
      });
    } catch {
      toast.error("Gagal menghapus.");
    }
  };

  const completedCount = bucketItems.filter((b) => b.is_completed).length;

  return (
      <div className="space-y-4 max-w-lg mx-auto pb-8">
        {/* Header */}
        <div className="flex items-center gap-2 px-1">
          <Link
            href="/features"
            className="p-2 -ml-2 rounded-full text-appText-light hover:text-appText hover:bg-surface/80 active:scale-95 transition-all"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-appText">
            Wishlist
          </h1>
        </div>

        {/* Wishlist Card Container */}
        <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-xs text-appText">
              Daftar Wishlist
            </h2>
            {bucketItems.length > 0 && (
              <span className="text-[11px] font-medium text-appText-muted">
                {completedCount}/{bucketItems.length}
              </span>
            )}
          </div>

          {/* Form Tambah Wishlist */}
          <form onSubmit={handleAddBucket} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Tulis wishlist..."
              value={newBucketText}
              onChange={(e) => setNewBucketText(e.target.value)}
              className="flex-1 min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-appText placeholder:text-appText-muted/70 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isAddingBucket || !newBucketText.trim()}
              className="shrink-0 gap-1 rounded-xl px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </Button>
          </form>

          {/* List Wishlist */}
          <div className="space-y-1.5 pt-1">
            {bucketItems.length === 0 ? (
              <p className="text-xs text-appText-muted text-center py-6">
                Belum ada wishlist.
              </p>
            ) : (
              bucketItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-all text-xs ${
                    item.is_completed
                      ? "bg-emerald-50/40 border-emerald-200/60"
                      : "bg-surface/90 border-border/70 shadow-2xs"
                  }`}
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleBucket(item)}
                      className={`h-4.5 w-4.5 mt-0.5 rounded-md flex items-center justify-center transition-colors shrink-0 ${
                        item.is_completed
                          ? "bg-emerald-600 text-white"
                          : "border border-border/80 bg-surface text-transparent"
                      }`}
                      title={item.is_completed ? "Tandai belum" : "Tandai tercapai"}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </button>
                    <div className="min-w-0">
                      <span
                        className={`break-words leading-relaxed ${
                          item.is_completed
                            ? "text-appText-light line-through"
                            : "text-appText font-medium"
                        }`}
                      >
                        {item.item_text}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBucket(item.id)}
                    className="p-1 rounded-lg text-appText-muted hover:text-status-error hover:bg-status-error/10 transition-colors shrink-0"
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
  );
}
