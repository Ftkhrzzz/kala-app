"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getActiveSession,
  startCoolDownSession,
  updateSharedNotes,
  resolveCoolDownSession,
  getReconciliationLogs,
} from "@/services/cooldown";
import { CoolDownSession, ReconciliationLog } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { isMockMode } from "@/lib/mockData";
import { formatDateIndo } from "@/lib/utils";
import {
  ShieldAlert,
  HeartHandshake,
  MessageSquareHeart,
  CheckCircle2,
  FileText,
  Sparkles,
  BookOpen,
} from "lucide-react";
import confetti from "canvas-confetti";

export default function CoolDownPage() {
  const { couple, partner } = useAuth();
  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(null);
  const [logs, setLogs] = useState<ReconciliationLog[]>([]);
  const [activeTab, setActiveTab] = useState<"room" | "archive">("room");

  // Start session modal
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [issueTopic, setIssueTopic] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  // Shared notes state
  const [notesText, setNotesText] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // Resolve modal
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [agreementInput, setAgreementInput] = useState("");
  const [isResolving, setIsResolving] = useState(false);

  const toast = useToast();
  const supabase = createClient();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const session = await getActiveSession(couple.id);
      setActiveSession(session);
      if (session) {
        setNotesText(session.shared_notes || "");
      }

      const pastLogs = await getReconciliationLogs(couple.id);
      setLogs(pastLogs);
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadData();

    if (!couple?.id || isMockMode()) return;

    // Realtime channel for cool-down session & note updates
    const channel = supabase
      .channel(`cooldown-${couple.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cool_down_sessions",
          filter: `couple_id=eq.${couple.id}`,
        },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [couple?.id, loadData, supabase]);

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple?.id) return;

    setIsStarting(true);
    try {
      const s = await startCoolDownSession(couple.id, issueTopic);
      setActiveSession(s);
      setNotesText("");
      setStartModalOpen(false);
      setIssueTopic("");
      toast.success("Sesi Cool-Down dimulai. Berbicaralah dengan lembut dan penuh kasih.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memulai sesi";
      toast.error(msg);
    } finally {
      setIsStarting(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!activeSession) return;
    setIsSavingNotes(true);
    try {
      await updateSharedNotes(activeSession.id, notesText);
      toast.success("Catatan pikiran bersama tersimpan & tersinkronisasi!");
    } catch {
      toast.error("Gagal menyimpan catatan.");
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !couple?.id || !agreementInput.trim()) return;

    setIsResolving(true);
    try {
      const newLog = await resolveCoolDownSession(activeSession.id, couple.id, agreementInput);
      setActiveSession(null);
      setLogs((prev) => [newLog, ...prev]);
      setResolveModalOpen(false);
      setAgreementInput("");
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success("Alhamdulillah, kesepakatan damai berhasil dicatat dan diarsipkan!");
      setActiveTab("archive");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mencatat kesepakatan";
      toast.error(msg);
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-appText">Cool-Down Room</h1>
            <p className="text-sm text-appText-light">
              Ruang tenang untuk mengurai perbedaan dengan kepala dingin dan hati terbuka.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-surface border border-border self-start">
            <button
              onClick={() => setActiveTab("room")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "room"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              <MessageSquareHeart className="h-3.5 w-3.5" />
              <span>Ruang Diskusi</span>
            </button>
            <button
              onClick={() => setActiveTab("archive")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "archive"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Arsip Kesepakatan ({logs.length})</span>
            </button>
          </div>
        </div>

        {activeTab === "room" ? (
          activeSession ? (
            /* Active Session UI */
            <div className="space-y-4">
              {/* Calm Banner */}
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-blue-950 flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-sm">
                    {activeSession.initial_issue
                      ? `Topik: "${activeSession.initial_issue}"`
                      : "Sesi Diskusi Damai Aktif"}
                  </p>
                  <p className="text-blue-900/80">
                    Ambil nafas panjang. Dengarkan perasaan satu sama lain tanpa memotong. Tujuannya adalah saling memahami, bukan memenangkan perdebatan.
                  </p>
                </div>
              </div>

              {/* Shared Collaborative Thoughts Pad */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span>Catatan Pikiran & Solusi Bersama</span>
                    </CardTitle>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/30 text-primary font-medium">
                      Tersinkronisasi Real-time
                    </span>
                  </div>
                  <CardDescription>
                    Kalian berdua dapat menuliskan perasaan, sudut pandang, atau usulan solusi di sini dengan tenang.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <textarea
                    rows={8}
                    value={notesText}
                    onChange={(e) => setNotesText(e.target.value)}
                    placeholder="Contoh: Aisha merasa lelah karena..., Bima mengusulkan agar..."
                    className="w-full rounded-lg border border-border p-3.5 text-sm text-appText focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-y"
                  />
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleSaveNotes}
                      isLoading={isSavingNotes}
                      className="w-full sm:w-auto"
                    >
                      Simpan Catatan
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setResolveModalOpen(true)}
                      className="w-full sm:w-auto gap-1.5"
                    >
                      <HeartHandshake className="h-4 w-4" />
                      <span>Capai Kesepakatan Damai</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* No Active Session State */
            <div className="text-center py-16 px-4 rounded-xl border border-dashed border-border bg-surface/50">
              <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                <HeartHandshake className="h-7 w-7" />
              </div>
              <h3 className="font-semibold text-lg text-appText">Suasana Hubungan Sedang Tenang</h3>
              <p className="text-xs text-appText-light mt-1 max-w-md mx-auto">
                Jika timbul rasa tidak nyaman, perbedaan pendapat, atau salah paham, jangan dipendam. Buka sesi Cool-Down untuk membicarakannya secara aman.
              </p>
              <Button
                variant="primary"
                onClick={() => setStartModalOpen(true)}
                className="mt-5 gap-2"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>Mulai Sesi Cool-Down</span>
              </Button>
            </div>
          )
        ) : (
          /* Archive (Reconciliation Logs) UI */
          <div className="space-y-4">
            {logs.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl border border-dashed border-border bg-surface/50">
                <BookOpen className="h-10 w-10 text-appText-light mx-auto mb-2 opacity-60" />
                <h3 className="font-medium text-appText">Belum Ada Catatan Rekonsiliasi</h3>
                <p className="text-xs text-appText-light mt-1">
                  Setiap kesepakatan damai yang kalian selesaikan di Cool-Down Room akan tersimpan abadi di sini sebagai pengingat komitmen.
                </p>
              </div>
            ) : (
              logs.map((log) => (
                <Card key={log.id} className="border-secondary/40">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-status-success shrink-0" />
                        <CardTitle className="text-base">Kesepakatan Damai</CardTitle>
                      </div>
                      <span className="text-xs text-appText-light">
                        {formatDateIndo(log.created_at)}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-appText bg-secondary/10 p-3 rounded-md border border-secondary/20 whitespace-pre-wrap">
                      {log.agreement_text}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Modal: Start Cool-Down Session */}
        <Modal
          isOpen={startModalOpen}
          onClose={() => setStartModalOpen(false)}
          title="Mulai Sesi Cool-Down"
          description="Tuliskan topik atau perasaan yang ingin diuraikan bersama secara perlahan."
        >
          <form onSubmit={handleStartSession} className="space-y-4">
            <Input
              label="Topik Masalah / Perasaan"
              placeholder="Contoh: Kesalahpahaman jadwal kemarin sore"
              value={issueTopic}
              onChange={(e) => setIssueTopic(e.target.value)}
              required
              autoFocus
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setStartModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isStarting}
              >
                Buka Ruang Cool-Down
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal: Resolve Agreement */}
        <Modal
          isOpen={resolveModalOpen}
          onClose={() => setResolveModalOpen(false)}
          title="Catat Kesepakatan Rekonsiliasi"
          description="Rangkum komitmen atau solusi bersama yang telah kalian sepakati agar dapat diingat selamanya."
        >
          <form onSubmit={handleResolve} className="space-y-4">
            <textarea
              rows={4}
              value={agreementInput}
              onChange={(e) => setAgreementInput(e.target.value)}
              placeholder="Contoh: Kami sepakat saling mengabari sebelum jam 6 sore jika ada perubahan jadwal..."
              required
              className="w-full rounded-lg border border-border p-3 text-sm text-appText focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none resize-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setResolveModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isResolving}
              >
                Simpan ke Arsip Damai
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}

