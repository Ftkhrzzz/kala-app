"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getCached,
  setCached,
  cooldownCacheKey,
  homeCacheKey,
  CoolDownCacheData,
  HomeCacheData,
} from "@/lib/appCache";
import {
  getActiveSession,
  startCoolDownSession,
  parseCoolDownData,
  updateStructuredDataPatch,
  resolveCoolDownSession,
  cancelCoolDownSession,
  getReconciliationLogs,
  requestDeleteReconciliationLog,
  cancelDeleteReconciliationLog,
  confirmDeleteReconciliationLog,
} from "@/services/cooldown";
import {
  getPledges,
  addPledge,
  requestDeletePledge,
  cancelDeleteRequest,
  confirmDeletePledge,
  getPledgeInvoices,
  createPledgeInvoice,
  payInstallment,
  claimInvoicePaid,
  confirmInvoicePaid,
} from "@/services/pledges";
import { notifyPartnerPush } from "@/services/push";
import { playSound } from "@/lib/sound";
import {
  CoolDownSession,
  ReconciliationLog,
  StructuredCoolDownData,
  CouplePledge,
  PledgeInvoice,
} from "@/types/database";
import { formatDateIndo } from "@/lib/utils";
import {
  HeartHandshake,
  MessageSquareHeart,
  CheckCircle2,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Check,
  CheckCheck,
  ScrollText,
  Plus,
  Coins,
  MessageCircleHeart,
  Handshake,
  Receipt,
  Clock,
  AlertCircle,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";

type MainTab = "room" | "archive" | "pledges";
type Step = 1 | 2 | 3 | 4;

// ── Reusable Sub-components (hoisted outside CoolDownPage so textarea keeps focus) ──

const MyCard = ({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) => (
  <div className={`p-3.5 rounded-2xl border bg-surface shadow-2xs space-y-2.5 ${accent ? "border-primary/25" : "border-secondary/40"}`}>
    {children}
  </div>
);

const CardLabel = ({ name, done, isPrimary }: { name: string; done?: boolean; isPrimary?: boolean }) => (
  <div className="flex items-center justify-between gap-2">
    <div className="flex items-center gap-2 min-w-0">
      <span className={`h-2 w-2 rounded-full shrink-0 ${isPrimary ? "bg-primary" : "bg-accent"}`} />
      <span className="text-xs font-bold text-appText truncate">{name}</span>
    </div>
    {done && (
      <span className="text-[10px] text-status-success font-semibold flex items-center gap-1 shrink-0">
        <CheckCheck className="h-3 w-3" /><span>Tersimpan</span>
      </span>
    )}
  </div>
);

const SavedBubble = ({ text, color = "primary", className = "" }: { text: string; color?: "primary" | "secondary"; className?: string }) => (
  <div className={`rounded-xl p-2.5 border ${color === "primary" ? "bg-primary/5 border-primary/15" : "bg-secondary/10 border-secondary/25"} ${className}`}>
    <p className="text-xs text-appText leading-relaxed break-words">&ldquo;{text}&rdquo;</p>
  </div>
);

const WaitingBox = ({ name }: { name: string }) => (
  <div className="text-center py-4 rounded-xl border border-dashed border-border">
    <p className="text-xs text-appText-light">Menunggu {name}...</p>
  </div>
);

const EditableTextarea = ({
  value, onChange, onSave, isSaving, placeholder, rows = 3, onEdit, isSaved,
}: {
  value: string; onChange: (v: string) => void; onSave: () => void;
  isSaving: boolean; placeholder: string; rows?: number;
  onEdit?: () => void; isSaved?: boolean;
}) => (
  isSaved && onEdit ? (
    <div className="relative">
      <SavedBubble text={value} className="pr-12" />
      <button type="button" onClick={onEdit} className="absolute top-2 right-2.5 text-[10px] font-semibold text-primary hover:underline cursor-pointer">
        Ubah
      </button>
    </div>
  ) : (
    <div className="space-y-2">
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border bg-surface p-2.5 text-xs text-appText focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none resize-none"
      />
      <div className="flex justify-end">
        <Button type="button" variant="primary" size="sm" onClick={onSave} isLoading={isSaving} className="rounded-xl h-8 px-3.5 text-xs gap-1">
          <Check className="h-3.5 w-3.5" /><span>Simpan</span>
        </Button>
      </div>
    </div>
  )
);

export default function CoolDownPage() {
  const { couple, partner, profile, partnerDisplayName } = useAuth();
  const initialCoolDown = couple?.id
    ? getCached<CoolDownCacheData>(cooldownCacheKey(couple.id))
    : undefined;
  const initialSession = initialCoolDown?.activeSession ?? null;
  const initialStructured = initialSession
    ? parseCoolDownData(initialSession.shared_notes)
    : {
        perspectives: {},
        acknowledgments: {},
        solutions: {},
        compromises: {},
        signatures: {},
      };
  const initialP = profile?.id ? initialStructured.perspectives[profile.id]?.feelings || "" : "";
  const initialA = profile?.id ? initialStructured.acknowledgments?.[profile.id]?.text || "" : "";
  const initialS = profile?.id ? initialStructured.solutions[profile.id]?.text || "" : "";
  const initialC = profile?.id ? initialStructured.compromises?.[profile.id]?.text || "" : "";

  const [activeSession, setActiveSession] = useState<CoolDownSession | null>(initialSession);
  const [structuredData, setStructuredData] = useState<StructuredCoolDownData>(initialStructured);
  const [logs, setLogs] = useState<ReconciliationLog[]>(initialCoolDown?.logs ?? []);
  const [pledges, setPledges] = useState<CouplePledge[]>(initialCoolDown?.pledges ?? []);
  const [invoices, setInvoices] = useState<PledgeInvoice[]>(initialCoolDown?.invoices ?? []);
  const [mainTab, setMainTab] = useState<MainTab>("room");
  const [currentStep, setCurrentStep] = useState<Step>(1);

  // Start modal
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [issueTopic, setIssueTopic] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  // Step 1 — Curhat
  const [myFeelings, setMyFeelings] = useState(initialP);
  const [isEditingFeelings, setIsEditingFeelings] = useState(!initialP);
  const [isSavingFeelings, setIsSavingFeelings] = useState(false);

  // Step 2 — Dengarkan
  const [myAck, setMyAck] = useState(initialA);
  const [isEditingAck, setIsEditingAck] = useState(!initialA);
  const [isSavingAck, setIsSavingAck] = useState(false);

  // Step 3 — Solusi
  const [mySolution, setMySolution] = useState(initialS);
  const [isEditingSolution, setIsEditingSolution] = useState(!initialS);
  const [isSavingSolution, setIsSavingSolution] = useState(false);

  // Step 4 — Sepakat / Kompromi
  const [showCompromiseForm, setShowCompromiseForm] = useState(false);
  const [myCompromise, setMyCompromise] = useState(initialC);
  const [isSavingCompromise, setIsSavingCompromise] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  // Cancel
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // Archive accordion
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Pledge form
  const [pledgeText, setPledgeText] = useState("");
  const [penaltyDesc, setPenaltyDesc] = useState("");
  const [penaltyAmount, setPenaltyAmount] = useState("");
  const [isAddingPledge, setIsAddingPledge] = useState(false);
  const [showPledgeForm, setShowPledgeForm] = useState(false);

  // Delete Pledge Confirmation Modal
  const [deletePledgeModalOpen, setDeletePledgeModalOpen] = useState(false);
  const [selectedPledgeToDelete, setSelectedPledgeToDelete] = useState<CouplePledge | null>(null);

  // Delete Archive Log Confirmation Modal
  const [deleteLogModalOpen, setDeleteLogModalOpen] = useState(false);
  const [selectedLogToDelete, setSelectedLogToDelete] = useState<ReconciliationLog | null>(null);
  const [isProcessingLogDelete, setIsProcessingLogDelete] = useState(false);

  // Send Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedPledgeForInvoice, setSelectedPledgeForInvoice] = useState<CouplePledge | null>(null);
  const [invoiceAmountInput, setInvoiceAmountInput] = useState("");
  const [invoiceNoteInput, setInvoiceNoteInput] = useState("");
  const [isSendingInvoice, setIsSendingInvoice] = useState(false);

  // Toggle paid history
  const [showPaidHistory, setShowPaidHistory] = useState(false);

  // Installment / Payment Modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentRole, setPaymentRole] = useState<"debtor" | "creditor">("creditor");
  const [paymentAmountInput, setPaymentAmountInput] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const toast = useToast();

  // Refs to prevent realtime reload from overwriting active typing drafts
  const loadedSessionIdRef = useRef<string | null>(initialSession?.id ?? null);
  const isEditingFeelingsRef = useRef(isEditingFeelings);
  const isEditingAckRef = useRef(isEditingAck);
  const isEditingSolutionRef = useRef(isEditingSolution);
  const showCompromiseFormRef = useRef(showCompromiseForm);
  isEditingFeelingsRef.current = isEditingFeelings;
  isEditingAckRef.current = isEditingAck;
  isEditingSolutionRef.current = isEditingSolution;
  showCompromiseFormRef.current = showCompromiseForm;

  // Support URL param e.g. /cool-down?tab=pledges
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab") as MainTab | null;
      if (tabParam && ["room", "archive", "pledges"].includes(tabParam)) {
        setMainTab(tabParam);
      }
    }
  }, []);

  // ── Load ────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const session = await getActiveSession(couple.id);
      setActiveSession(session);
      if (!session) {
        loadedSessionIdRef.current = null;
      } else {
        const isNewSession = loadedSessionIdRef.current !== session.id;
        loadedSessionIdRef.current = session.id;
        const parsed = parseCoolDownData(session.shared_notes);
        setStructuredData(parsed);

        if (profile?.id) {
          const pText = parsed.perspectives[profile.id]?.feelings || "";
          const aText = parsed.acknowledgments?.[profile.id]?.text || "";
          const sText = parsed.solutions[profile.id]?.text || "";
          const cText = parsed.compromises?.[profile.id]?.text || "";

          if (isNewSession) {
            setMyFeelings(pText);
            setIsEditingFeelings(!pText);
            setMyAck(aText);
            setIsEditingAck(!aText);
            setMySolution(sText);
            setIsEditingSolution(!sText);
            setMyCompromise(cText);
          } else {
            if (!isEditingFeelingsRef.current) setMyFeelings(pText);
            if (!isEditingAckRef.current) setMyAck(aText);
            if (!isEditingSolutionRef.current) setMySolution(sText);
            if (!showCompromiseFormRef.current) setMyCompromise(cText);
          }
        }
      }
      const [pastLogs, pledgeList, invoiceList] = await Promise.all([
        getReconciliationLogs(couple.id),
        getPledges(couple.id),
        getPledgeInvoices(couple.id),
      ]);
      setLogs(pastLogs);
      setPledges(pledgeList);
      setInvoices(invoiceList);
      setCached<CoolDownCacheData>(cooldownCacheKey(couple.id), {
        activeSession: session,
        logs: pastLogs,
        pledges: pledgeList,
        invoices: invoiceList,
      });
      const prevHome = getCached<HomeCacheData>(homeCacheKey(couple.id));
      setCached<HomeCacheData>(homeCacheKey(couple.id), {
        activeHug: prevHome?.activeHug ?? null,
        activeSession: session,
        invoices: invoiceList,
      });
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id, profile?.id]);

  useEffect(() => {
    loadData();
    window.addEventListener("kala_cooldown_updated", loadData);
    return () => window.removeEventListener("kala_cooldown_updated", loadData);
  }, [loadData]);

  // ── Cool Down Handlers ──────────────────────────────────

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple?.id) return;
    setIsStarting(true);
    try {
      const s = await startCoolDownSession(couple.id, issueTopic.trim());
      loadedSessionIdRef.current = s.id;
      setActiveSession(s);
      setStructuredData({ perspectives: {}, acknowledgments: {}, solutions: {}, compromises: {}, signatures: {} });
      setMyFeelings(""); setIsEditingFeelings(true);
      setMyAck(""); setIsEditingAck(true);
      setMySolution(""); setIsEditingSolution(true);
      setMyCompromise(""); setShowCompromiseForm(false);
      setCurrentStep(1);
      setStartModalOpen(false);
      const topicForPush = issueTopic.trim() || "Diskusi Bersama";
      setIssueTopic("");
      notifyPartnerPush({
        title: "Deep Talk",
        body: `{sender} mengajak diskusi: ${topicForPush}`,
        url: "/cool-down",
        tag: "kala-cooldown",
      });
      toast.success("Deep Talk dibuka. Ambil napas, lalu mulai.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memulai sesi");
    } finally {
      setIsStarting(false);
    }
  };

  const handleSaveFeelings = async () => {
    if (!activeSession || !profile?.id) return;
    if (!myFeelings.trim()) { toast.error("Tuliskan apa yang kamu rasakan."); return; }
    setIsSavingFeelings(true);
    try {
      const updated = await updateStructuredDataPatch(activeSession.id, (latest) => ({
        ...latest,
        perspectives: {
          ...latest.perspectives,
          [profile.id]: { feelings: myFeelings.trim(), updated_at: new Date().toISOString() },
        },
      }));
      setStructuredData(updated);
      setIsEditingFeelings(false);
    } catch { toast.error("Gagal menyimpan."); }
    finally { setIsSavingFeelings(false); }
  };

  const handleSaveAck = async () => {
    if (!activeSession || !profile?.id) return;
    if (!myAck.trim()) { toast.error("Tuliskan tanggapanmu."); return; }
    setIsSavingAck(true);
    try {
      const updated = await updateStructuredDataPatch(activeSession.id, (latest) => ({
        ...latest,
        acknowledgments: {
          ...latest.acknowledgments,
          [profile.id]: { text: myAck.trim(), updated_at: new Date().toISOString() },
        },
      }));
      setStructuredData(updated);
      setIsEditingAck(false);
    } catch { toast.error("Gagal menyimpan."); }
    finally { setIsSavingAck(false); }
  };

  const handleSaveSolution = async () => {
    if (!activeSession || !profile?.id) return;
    if (!mySolution.trim()) { toast.error("Tuliskan solusimu."); return; }
    setIsSavingSolution(true);
    try {
      const updated = await updateStructuredDataPatch(activeSession.id, (latest) => ({
        ...latest,
        solutions: {
          ...latest.solutions,
          [profile.id]: { text: mySolution.trim(), updated_at: new Date().toISOString() },
        },
      }));
      setStructuredData(updated);
      setIsEditingSolution(false);
    } catch { toast.error("Gagal menyimpan."); }
    finally { setIsSavingSolution(false); }
  };

  const handleSign = async (asUserId?: string) => {
    if (!activeSession) return;
    const targetId = asUserId || profile?.id;
    if (!targetId) return;
    try {
      const updated = await updateStructuredDataPatch(activeSession.id, (latest) => ({
        ...latest,
        compromises: {
          ...latest.compromises,
          [targetId]: { text: "", updated_at: new Date().toISOString() },
        },
        signatures: {
          ...latest.signatures,
          [targetId]: { signed: true, signed_at: new Date().toISOString() },
        },
      }));
      setStructuredData(updated);
      if (targetId === profile?.id) {
        setShowCompromiseForm(false);
        notifyPartnerPush({
          title: "Deep Talk",
          body: "{sender} menyetujui kesepakatan",
          url: "/cool-down",
          tag: "kala-cooldown",
        });
      }
      const myId = profile?.id;
      const pId = partner?.id;
      const bothSigned = myId && pId && (targetId === myId ? updated.signatures[pId]?.signed : updated.signatures[myId]?.signed);
      if (bothSigned) {
        playSound("success");
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        toast.success("Kalian berdua sepakat! Siap dikunci.");
      } else {
        toast.success("Persetujuanmu dicatat.");
      }
    } catch { toast.error("Gagal."); }
  };

  const handleSaveCompromise = async () => {
    if (!activeSession || !profile?.id) return;
    if (!myCompromise.trim()) { toast.error("Tuliskan usulan kompromimu."); return; }
    setIsSavingCompromise(true);
    try {
      const updated = await updateStructuredDataPatch(activeSession.id, (latest) => ({
        ...latest,
        compromises: {
          ...latest.compromises,
          [profile.id]: { text: myCompromise.trim(), updated_at: new Date().toISOString() },
        },
        signatures: {
          ...latest.signatures,
          [profile.id]: { signed: false },
        },
      }));
      setStructuredData(updated);
      setShowCompromiseForm(false);
      notifyPartnerPush({
        title: "Deep Talk",
        body: "{sender} mengirim usulan kompromi",
        url: "/cool-down",
        tag: "kala-cooldown",
      });
      toast.success("Usulan kompromi terkirim ke pasangan.");
    } catch { toast.error("Gagal menyimpan."); }
    finally { setIsSavingCompromise(false); }
  };

  const handleFinalizePact = async () => {
    if (!activeSession || !couple?.id) return;
    setIsResolving(true);
    try {
      const topic = activeSession.initial_issue || "Diskusi Damai";
      const myP = profile?.id ? structuredData.perspectives[profile.id]?.feelings : "";
      const partP = partner?.id ? structuredData.perspectives[partner.id]?.feelings : "";
      const myS = profile?.id ? structuredData.solutions[profile.id]?.text : "";
      const partS = partner?.id ? structuredData.solutions[partner.id]?.text : "";
      const myC = profile?.id ? structuredData.compromises?.[profile.id]?.text : "";
      const partC = partner?.id ? structuredData.compromises?.[partner.id]?.text : "";
      const hasCompromise = myC || partC;

      let summaryText = `Topik: "${topic}"\n\nCurhat ${profile?.username || "Kamu"}:\n${myP || "-"}\n\nCurhat ${partnerDisplayName || "Pasangan"}:\n${partP || "-"}\n\nSolusi ${profile?.username || "Kamu"}:\n${myS || "-"}\n\nSolusi ${partnerDisplayName || "Pasangan"}:\n${partS || "-"}`;
      if (hasCompromise) {
        summaryText += `\n\nKompromi Bersama:\n${myC || partC}`;
      }

      const newLog = await resolveCoolDownSession(activeSession.id, couple.id, summaryText);
      setActiveSession(null);
      setLogs((prev) => [newLog, ...prev]);
      setMainTab("archive");
      playSound("success");
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.5 } });
      toast.success("Kesepakatan berhasil dikunci ke Arsip!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menyelesaikan sesi");
    } finally {
      setIsResolving(false);
    }
  };

  const handleCancelSession = async () => {
    if (!activeSession || !couple?.id) return;
    setIsCancelling(true);
    try {
      await cancelCoolDownSession(activeSession.id, couple.id);
      setActiveSession(null);
      setCancelModalOpen(false);
      toast.success("Sesi ditutup.");
    } catch { toast.error("Gagal membatalkan."); }
    finally { setIsCancelling(false); }
  };

  // ── Pledge Handlers ─────────────────────────────────────

  const handleAddPledge = async () => {
    if (!couple?.id || !pledgeText.trim() || !penaltyDesc.trim()) {
      toast.error("Isi janji dan konsekuensinya.");
      return;
    }
    setIsAddingPledge(true);
    try {
      const amount = penaltyAmount ? parseInt(penaltyAmount.replace(/\D/g, "")) : undefined;
      const newPledge = await addPledge(couple.id, pledgeText, penaltyDesc, amount);
      setPledges((prev) => [newPledge, ...prev]);
      setPledgeText(""); setPenaltyDesc(""); setPenaltyAmount("");
      setShowPledgeForm(false);
      toast.success("Janji bersama berhasil ditambahkan!");
    } catch { toast.error("Gagal menambahkan janji."); }
    finally { setIsAddingPledge(false); }
  };

  // Ajukan Hapus Janji (tidak bisa sepihak)
  const handleInitiateDelete = (pledge: CouplePledge) => {
    setSelectedPledgeToDelete(pledge);
    setDeletePledgeModalOpen(true);
  };

  const handleConfirmRequestDelete = async () => {
    if (!selectedPledgeToDelete || !profile?.id) return;
    try {
      await requestDeletePledge(selectedPledgeToDelete.id, profile.id);
      setPledges((prev) =>
        prev.map((p) =>
          p.id === selectedPledgeToDelete.id
            ? { ...p, delete_requested_by: profile.id, delete_requested_at: new Date().toISOString() }
            : p
        )
      );
      setDeletePledgeModalOpen(false);
      setSelectedPledgeToDelete(null);
      notifyPartnerPush({
        title: "Hapus janji",
        body: "{sender} mengajukan hapus janji",
        url: "/cool-down?tab=pledges",
        tag: "kala-pledge",
      });
      toast.success(`Pengajuan hapus janji dikirim ke ${partnerDisplayName}.`);
    } catch {
      toast.error("Gagal mengajukan penghapusan.");
    }
  };

  const handleCancelDelete = async (pledgeId: string) => {
    try {
      await cancelDeleteRequest(pledgeId);
      setPledges((prev) =>
        prev.map((p) => (p.id === pledgeId ? { ...p, delete_requested_by: null, delete_requested_at: null } : p))
      );
      toast.success("Pengajuan hapus dibatalkan.");
    } catch {
      toast.error("Gagal membatalkan.");
    }
  };

  const handleApproveDelete = async (pledgeId: string) => {
    try {
      await confirmDeletePledge(pledgeId);
      setPledges((prev) => prev.filter((p) => p.id !== pledgeId));
      toast.success("Janji telah resmi dihapus dengan persetujuan kedua pihak.");
    } catch {
      toast.error("Gagal menghapus janji.");
    }
  };

  // ── Archive Log Mutual-Approval Delete Handlers ─────────

  const syncArchiveLogsCache = (nextLogs: ReconciliationLog[]) => {
    if (!couple?.id) return;
    setCached<CoolDownCacheData>(cooldownCacheKey(couple.id), {
      activeSession,
      logs: nextLogs,
      pledges,
      invoices,
    });
  };

  const handleInitiateDeleteLog = (log: ReconciliationLog) => {
    setSelectedLogToDelete(log);
    setDeleteLogModalOpen(true);
  };

  const handleConfirmRequestDeleteLog = async () => {
    if (!selectedLogToDelete || !profile?.id) return;
    setIsProcessingLogDelete(true);
    try {
      await requestDeleteReconciliationLog(selectedLogToDelete.id, profile.id);
      const nextLogs = logs.map((l) =>
        l.id === selectedLogToDelete.id
          ? {
              ...l,
              delete_requested_by: profile.id,
              delete_requested_at: new Date().toISOString(),
            }
          : l
      );
      setLogs(nextLogs);
      syncArchiveLogsCache(nextLogs);
      setDeleteLogModalOpen(false);
      setSelectedLogToDelete(null);
      notifyPartnerPush({
        title: "Hapus arsip",
        body: "{sender} mengajukan hapus arsip Deep Talk",
        url: "/cool-down?tab=archive",
        tag: "kala-cooldown",
      });
      toast.success(`Pengajuan hapus arsip dikirim ke ${partnerDisplayName}.`);
    } catch {
      toast.error("Gagal mengajukan hapus arsip.");
    } finally {
      setIsProcessingLogDelete(false);
    }
  };

  const handleCancelDeleteLog = async (logId: string) => {
    setIsProcessingLogDelete(true);
    try {
      await cancelDeleteReconciliationLog(logId);
      const nextLogs = logs.map((l) =>
        l.id === logId
          ? { ...l, delete_requested_by: null, delete_requested_at: null }
          : l
      );
      setLogs(nextLogs);
      syncArchiveLogsCache(nextLogs);
      toast.success("Pengajuan hapus arsip dibatalkan.");
    } catch {
      toast.error("Gagal membatalkan pengajuan.");
    } finally {
      setIsProcessingLogDelete(false);
    }
  };

  const handleApproveDeleteLog = async (logId: string) => {
    if (!profile?.id) return;
    setIsProcessingLogDelete(true);
    try {
      await confirmDeleteReconciliationLog(logId, profile.id);
      const nextLogs = logs.filter((l) => l.id !== logId);
      setLogs(nextLogs);
      syncArchiveLogsCache(nextLogs);
      if (expandedLogId === logId) {
        setExpandedLogId(null);
      }
      toast.success("Arsip berhasil dihapus dengan persetujuan berdua.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus arsip.");
    } finally {
      setIsProcessingLogDelete(false);
    }
  };

  // ── Invoice / Tagihan Denda Handlers ────────────────────

  const handleOpenInvoiceModal = (pledge: CouplePledge) => {
    setSelectedPledgeForInvoice(pledge);
    setInvoiceAmountInput(pledge.penalty_amount ? String(pledge.penalty_amount) : "500000");
    setInvoiceNoteInput("");
    setInvoiceModalOpen(true);
  };

  const handleSendInvoice = async () => {
    if (!couple?.id || !selectedPledgeForInvoice || !profile?.id || !partner?.id) return;
    const amount = parseInt(invoiceAmountInput.replace(/\D/g, "")) || 0;
    if (amount <= 0) {
      toast.error("Masukkan nominal denda yang valid.");
      return;
    }

    setIsSendingInvoice(true);
    try {
      const newInv = await createPledgeInvoice(
        couple.id,
        selectedPledgeForInvoice.id,
        selectedPledgeForInvoice.pledge_text,
        profile.id,
        partner.id,
        amount,
        invoiceNoteInput
      );
      setInvoices((prev) => [newInv, ...prev]);
      setInvoiceModalOpen(false);
      setSelectedPledgeForInvoice(null);
      confetti({ particleCount: 70, spread: 50, origin: { y: 0.6 } });
      notifyPartnerPush({
        title: "Tagihan denda",
        body: `{sender} menagih Rp ${amount.toLocaleString("id-ID")}`,
        url: "/cool-down?tab=pledges",
        tag: "kala-pledge",
      });
      toast.success(`Tagihan denda Rp ${amount.toLocaleString("id-ID")} dikirim ke ${partnerDisplayName}!`);
    } catch {
      toast.error("Gagal mengirim tagihan.");
    } finally {
      setIsSendingInvoice(false);
    }
  };

  const openPaymentModal = (role: "debtor" | "creditor", defaultAmount: number) => {
    setPaymentRole(role);
    setPaymentAmountInput(String(defaultAmount));
    setPaymentModalOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!couple?.id || !profile?.id || !partner?.id) return;
    const amount = parseInt(paymentAmountInput.replace(/\D/g, "")) || 0;
    if (amount <= 0) {
      toast.error("Masukkan nominal pembayaran yang valid.");
      return;
    }

    setIsProcessingPayment(true);
    try {
      if (paymentRole === "debtor") {
        await payInstallment(couple.id, profile.id, amount, true);
        notifyPartnerPush({
          title: "Pembayaran denda",
          body: `{sender} klaim bayar Rp ${amount.toLocaleString("id-ID")}`,
          url: "/cool-down?tab=pledges",
          tag: "kala-pledge",
        });
        toast.success(`Konfirmasi pembayaran Rp ${amount.toLocaleString("id-ID")} terkirim ke ${partnerDisplayName}.`);
      } else {
        await payInstallment(couple.id, partner.id, amount, false);
        playSound("success");
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
        toast.success(`Pembayaran Rp ${amount.toLocaleString("id-ID")} berhasil dicatat.`);
      }
      setPaymentModalOpen(false);
      const updated = await getPledgeInvoices(couple.id);
      setInvoices(updated);
    } catch {
      toast.error("Gagal memproses pembayaran.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleMarkAllPaidDirectly = async () => {
    if (!couple?.id || !partner?.id) return;
    try {
      await payInstallment(couple.id, partner.id, totalReceivable, false);
      playSound("success");
      confetti({ particleCount: 90, spread: 60, origin: { y: 0.6 } });
      toast.success("Denda resmi ditandai lunas.");
      const updated = await getPledgeInvoices(couple.id);
      setInvoices(updated);
    } catch {
      toast.error("Gagal menandai lunas.");
    }
  };

  // ── Calculations for Invoices & Debts ───────────────────

  const getRemaining = (inv: PledgeInvoice) => Math.max(0, inv.amount - (inv.paid_amount || 0));

  const myDebts = invoices.filter((i) => i.target_user_id === profile?.id && i.status !== "paid");
  const myReceivables = invoices.filter((i) => i.issuer_id === profile?.id && i.status !== "paid");
  const paidInvoices = invoices.filter((i) => i.status === "paid");

  const totalMyDebt = myDebts.reduce((sum, i) => sum + getRemaining(i), 0);
  const totalReceivable = myReceivables.reduce((sum, i) => sum + getRemaining(i), 0);
  const hasClaimedByPartner = myReceivables.some((i) => i.status === "claimed");

  // Derived cool down state
  const myPerspective = profile?.id ? structuredData.perspectives[profile.id] : null;
  const partnerPerspective = partner?.id ? structuredData.perspectives[partner.id] : null;
  const myAckData = profile?.id ? structuredData.acknowledgments?.[profile.id] : null;
  const partnerAckData = partner?.id ? structuredData.acknowledgments?.[partner.id] : null;
  const mySolutionData = profile?.id ? structuredData.solutions[profile.id] : null;
  const partnerSolutionData = partner?.id ? structuredData.solutions[partner.id] : null;
  const myCompromiseData = profile?.id ? structuredData.compromises?.[profile.id] : null;
  const partnerCompromiseData = partner?.id ? structuredData.compromises?.[partner.id] : null;
  const mySigned = Boolean(profile?.id && structuredData.signatures[profile.id]?.signed);
  const partnerSigned = Boolean(partner?.id && structuredData.signatures[partner.id]?.signed);
  const bothSigned = mySigned && partnerSigned;
  const anyCompromise = myCompromiseData?.text || partnerCompromiseData?.text;

  const stepLabels = ["Curhat", "Dengarkan", "Solusi", "Sepakat"];

  return (
      <div className="space-y-4 max-w-xl mx-auto pb-8">

        {/* Header + Back + Cancel */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Link
              href="/features"
              className="p-2 -ml-2 rounded-full text-appText-light hover:text-appText hover:bg-surface/80 active:scale-95 transition-all"
              aria-label="Kembali"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-appText">Deep Talk</h1>
          </div>
          {activeSession && (
            <button onClick={() => setCancelModalOpen(true)} className="text-xs text-status-error/80 hover:text-status-error font-medium transition-colors cursor-pointer">
              Batalkan Sesi
            </button>
          )}
        </div>

        {/* 3 Tabs */}
        <div className="space-y-3">
          <div className="flex items-center p-1 rounded-2xl bg-surface border border-border gap-0.5">
            {(["room", "archive", "pledges"] as MainTab[]).map((tab) => {
              const icons = { room: MessageSquareHeart, archive: BookOpen, pledges: ScrollText };
              const debtBadge = tab === "pledges" && totalMyDebt > 0;
              const labels = {
                room: "Diskusi",
                archive: `Arsip (${logs.length})`,
                pledges: `Janji (${pledges.length})`,
              };
              const Icon = icons[tab];
              return (
                <button
                  key={tab}
                  onClick={() => setMainTab(tab)}
                  className={`flex-1 flex items-center justify-center gap-1 px-1.5 py-2 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all relative ${
                    mainTab === tab ? "bg-primary text-white shadow-xs" : "text-appText-light hover:text-appText"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{labels[tab]}</span>
                  {debtBadge && (
                    <span className="h-2 w-2 rounded-full bg-red-500 absolute top-1.5 right-1.5 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── ROOM TAB ─────────────────────────────── */}
        {mainTab === "room" && (
          activeSession ? (
            <div className="space-y-3.5">
              {/* Topic Banner */}
              <div className="p-3 rounded-2xl bg-primary/8 border border-primary/20 flex items-center gap-3">
                <div className="h-8 w-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-primary font-bold uppercase tracking-wider">Topik</p>
                  <p className="text-sm font-bold text-appText truncate">&ldquo;{activeSession.initial_issue || "Diskusi Bersama"}&rdquo;</p>
                </div>
              </div>

              {/* 4-Step Pills */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-surface rounded-2xl border border-border">
                {([1, 2, 3, 4] as Step[]).map((step) => (
                  <button key={step} type="button" onClick={() => setCurrentStep(step)}
                    className={`py-2 rounded-xl text-[10px] font-bold transition-all leading-tight ${currentStep === step ? "bg-primary text-white shadow-xs" : "text-appText-light hover:text-appText"}`}>
                    <span className="block">{step}.</span>
                    <span className="block">{stepLabels[step - 1]}</span>
                  </button>
                ))}
              </div>

              {/* ── STEP 1: CURHAT ── */}
              {currentStep === 1 && (
                <div className="space-y-3">
                  <MyCard accent>
                    <CardLabel name={profile?.username || "Kamu"} done={!isEditingFeelings && !!myPerspective} isPrimary />
                    <EditableTextarea
                      value={myFeelings}
                      onChange={setMyFeelings}
                      onSave={handleSaveFeelings}
                      isSaving={isSavingFeelings}
                      placeholder="Tulis perasaanmu..."
                      isSaved={!isEditingFeelings && !!myPerspective}
                      onEdit={() => setIsEditingFeelings(true)}
                    />
                  </MyCard>

                  <MyCard>
                    <CardLabel name={partnerDisplayName || "Pasangan"} done={!!partnerPerspective} />
                    {partnerPerspective
                      ? <SavedBubble text={partnerPerspective.feelings} color="secondary" />
                      : <WaitingBox name={partnerDisplayName || "Pasangan"} />}
                  </MyCard>

                  <Button variant="primary" size="md" onClick={() => setCurrentStep(2)} className="w-full gap-1.5 rounded-2xl text-xs font-bold">
                    <span>Lanjut: Dengarkan Pasangan</span><ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* ── STEP 2: DENGARKAN ── */}
              {currentStep === 2 && (
                <div className="space-y-3">
                  {partnerPerspective ? (
                    <div className="p-3.5 rounded-2xl bg-secondary/8 border border-secondary/30 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <MessageCircleHeart className="h-3.5 w-3.5 text-accent" />
                        <p className="text-[10px] font-bold text-accent uppercase tracking-wide">Curhat {partnerDisplayName || "Pasangan"}</p>
                      </div>
                      <p className="text-xs text-appText leading-relaxed">&ldquo;{partnerPerspective.feelings}&rdquo;</p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-surface border border-dashed border-border text-center">
                      <p className="text-xs text-appText-light">{partnerDisplayName || "Pasangan"} belum mengisi curhatnya.</p>
                    </div>
                  )}

                  <MyCard accent>
                    <CardLabel name={`Tanggapan ${profile?.username || "Kamu"}`} done={!isEditingAck && !!myAckData} isPrimary />
                    <EditableTextarea
                      value={myAck}
                      onChange={setMyAck}
                      onSave={handleSaveAck}
                      isSaving={isSavingAck}
                      placeholder="Tulis tanggapanmu..."
                      rows={3}
                      isSaved={!isEditingAck && !!myAckData}
                      onEdit={() => setIsEditingAck(true)}
                    />
                  </MyCard>

                  <MyCard>
                    <CardLabel name={`Tanggapan ${partnerDisplayName || "Pasangan"}`} done={!!partnerAckData} />
                    {partnerAckData
                      ? <SavedBubble text={partnerAckData.text} color="secondary" />
                      : <WaitingBox name={partnerDisplayName || "Pasangan"} />}
                  </MyCard>

                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setCurrentStep(1)} className="rounded-xl text-xs h-9 px-3 gap-1">
                      <ChevronLeft className="h-3.5 w-3.5" /><span>Kembali</span>
                    </Button>
                    <Button variant="primary" size="md" onClick={() => setCurrentStep(3)} disabled={!myAckData} className="flex-1 gap-1.5 rounded-2xl text-xs font-bold">
                      <span>Lanjut: Solusi</span><ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ── STEP 3: SOLUSI ── */}
              {currentStep === 3 && (
                <div className="space-y-3">
                  <MyCard accent>
                    <CardLabel name={`Solusi ${profile?.username || "Kamu"}`} done={!isEditingSolution && !!mySolutionData} isPrimary />
                    <EditableTextarea
                      value={mySolution}
                      onChange={setMySolution}
                      onSave={handleSaveSolution}
                      isSaving={isSavingSolution}
                      placeholder="Usulan solusi..."
                      isSaved={!isEditingSolution && !!mySolutionData}
                      onEdit={() => setIsEditingSolution(true)}
                    />
                  </MyCard>

                  <MyCard>
                    <CardLabel name={`Solusi ${partnerDisplayName || "Pasangan"}`} done={!!partnerSolutionData} />
                    {partnerSolutionData
                      ? <SavedBubble text={partnerSolutionData.text} color="secondary" />
                      : <WaitingBox name={partnerDisplayName || "Pasangan"} />}
                  </MyCard>

                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setCurrentStep(2)} className="rounded-xl text-xs h-9 px-3 gap-1">
                      <ChevronLeft className="h-3.5 w-3.5" /><span>Kembali</span>
                    </Button>
                    <Button variant="primary" size="md" onClick={() => setCurrentStep(4)} disabled={!mySolutionData} className="flex-1 gap-1.5 rounded-2xl text-xs font-bold">
                      <span>Lanjut: Sepakat?</span><ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ── STEP 4: SEPAKAT ── */}
              {currentStep === 4 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-primary/5 border border-primary/15 p-3 space-y-1">
                      <p className="text-[10px] font-bold text-primary">{profile?.username || "Kamu"}</p>
                      <p className="text-[11px] text-appText leading-relaxed">{mySolutionData?.text || "-"}</p>
                    </div>
                    <div className="rounded-2xl bg-secondary/10 border border-secondary/25 p-3 space-y-1">
                      <p className="text-[10px] font-bold text-accent">{partnerDisplayName || "Pasangan"}</p>
                      <p className="text-[11px] text-appText leading-relaxed">{partnerSolutionData?.text || "Belum mengisi"}</p>
                    </div>
                  </div>

                  {anyCompromise && (
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <Handshake className="h-3.5 w-3.5 text-amber-600" />
                        <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wide">Usulan Kompromi</p>
                      </div>
                      <p className="text-xs text-amber-900 leading-relaxed">{anyCompromise}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Kamu */}
                    <div className={`p-3 rounded-2xl border text-center transition-all ${mySigned ? "bg-green-50 border-green-300" : "bg-surface border-border"}`}>
                      <p className="text-xs font-bold text-appText truncate">{profile?.username || "Kamu"}</p>
                      {mySigned ? (
                        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3 w-3" /><span>Setuju</span>
                        </div>
                      ) : (
                        <Button variant="primary" size="sm" onClick={() => handleSign(profile?.id)} className="w-full text-xs rounded-xl mt-2 h-8">
                          Saya Setuju
                        </Button>
                      )}
                    </div>

                    {/* Pasangan */}
                    <div className={`p-3 rounded-2xl border text-center transition-all ${partnerSigned ? "bg-green-50 border-green-300" : "bg-surface border-border"}`}>
                      <p className="text-xs font-bold text-appText truncate">{partnerDisplayName || "Pasangan"}</p>
                      {partnerSigned ? (
                        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3 w-3" /><span>Setuju</span>
                        </div>
                      ) : (
                        <p className="text-[10px] text-appText-light mt-1">Menunggu...</p>
                      )}
                    </div>
                  </div>

                  {!mySigned && (
                    !showCompromiseForm ? (
                      <button
                        type="button"
                        onClick={() => setShowCompromiseForm(true)}
                        className="w-full text-xs text-primary font-semibold py-2 hover:underline"
                      >
                        Belum sepakat? Usul kompromi →
                      </button>
                    ) : (
                      <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50 space-y-2.5">
                        <p className="text-xs font-bold text-amber-800">Usul Kompromi</p>
                        <textarea
                          rows={3}
                          value={myCompromise}
                          onChange={(e) => setMyCompromise(e.target.value)}
                          placeholder="Tulis usulan kompromi..."
                          className="w-full rounded-xl border border-amber-300 bg-surface p-2.5 text-xs text-appText focus:border-amber-500 outline-none resize-none"
                        />
                        <div className="flex gap-2">
                          <Button variant="secondary" size="sm" onClick={() => setShowCompromiseForm(false)} className="rounded-xl text-xs flex-1">Batal</Button>
                          <Button variant="primary" size="sm" onClick={handleSaveCompromise} isLoading={isSavingCompromise} disabled={!myCompromise.trim()} className="rounded-xl text-xs flex-1 font-bold">
                            Kirim Usulan
                          </Button>
                        </div>
                      </div>
                    )
                  )}

                  {bothSigned && (
                    <Button variant="primary" size="md" onClick={handleFinalizePact} isLoading={isResolving} className="w-full text-xs rounded-2xl gap-1.5 font-bold bg-green-600 hover:bg-green-700">
                      <HeartHandshake className="h-4 w-4" /><span>Kunci &amp; Simpan ke Arsip</span>
                    </Button>
                  )}

                  <Button variant="secondary" size="sm" onClick={() => setCurrentStep(3)} className="rounded-xl text-xs h-8 px-3 gap-1">
                    <ChevronLeft className="h-3.5 w-3.5" /><span>Kembali ke Solusi</span>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex justify-center py-10">
              <button
                type="button"
                onClick={() => setStartModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-appText-light hover:text-appText bg-surface border border-border/80 hover:border-border transition-all active:scale-95 cursor-pointer shadow-2xs"
              >
                <Plus className="h-3.5 w-3.5 text-appText-light" />
                <span>Mulai Deep Talk</span>
              </button>
            </div>
          )
        )}

        {/* ── ARCHIVE TAB ─────────────────────────── */}
        {mainTab === "archive" && (
          <div className="space-y-1.5">
            {logs.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-border bg-surface/50">
                <p className="text-xs text-appText-light">Belum ada arsip</p>
              </div>
            ) : (
              <>
                <p className="text-[11px] text-appText-light px-1 pb-1">{logs.length} kesepakatan tersimpan</p>
                {logs.map((log, idx) => {
                  const isOpen = expandedLogId === log.id;
                  const firstLine = log.agreement_text.split("\n")[0] || "Kesepakatan";
                  const topic = firstLine.replace(/^Topik:\s*"|"$/g, "").replace(/^Topik:\s*/, "");
                  const isDeleteRequestedByMe = log.delete_requested_by === profile?.id;
                  const isDeleteRequestedByPartner = Boolean(
                    log.delete_requested_by && log.delete_requested_by !== profile?.id
                  );

                  return (
                    <div
                      key={log.id}
                      className={`rounded-2xl border bg-surface overflow-hidden transition-all ${
                        isDeleteRequestedByPartner
                          ? "border-red-300 bg-red-50/30"
                          : isDeleteRequestedByMe
                          ? "border-amber-300/80"
                          : isOpen
                          ? "border-primary/30 shadow-xs"
                          : "border-border"
                      }`}
                    >
                      <div className="flex items-center gap-1 pr-2">
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isOpen ? null : log.id)}
                          className="flex-1 min-w-0 flex items-center justify-between gap-3 px-3.5 py-3 text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-6 w-6 rounded-lg bg-status-success/10 text-status-success flex items-center justify-center shrink-0">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-appText truncate">{topic || `Sesi #${logs.length - idx}`}</p>
                              <p className="text-[10px] text-appText-light">{formatDateIndo(log.created_at)}</p>
                            </div>
                          </div>
                          <ChevronRight className={`h-4 w-4 text-appText-light shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
                        </button>

                        {!log.delete_requested_by && (
                          <button
                            type="button"
                            onClick={() => handleInitiateDeleteLog(log)}
                            className="p-2 rounded-lg text-appText-light hover:text-status-error hover:bg-status-error/10 transition-colors shrink-0"
                            title="Ajukan hapus arsip"
                            aria-label="Ajukan hapus arsip"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {isDeleteRequestedByMe && (
                        <div className="mx-3 mb-2.5 p-2 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-amber-800 flex items-center gap-1.5 min-w-0">
                            <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                            <span>Menunggu persetujuan {partnerDisplayName}</span>
                          </span>
                          <button
                            type="button"
                            disabled={isProcessingLogDelete}
                            onClick={() => handleCancelDeleteLog(log.id)}
                            className="text-[11px] font-bold text-status-error hover:underline shrink-0"
                          >
                            Batal
                          </button>
                        </div>
                      )}

                      {isDeleteRequestedByPartner && (
                        <div className="mx-3 mb-2.5 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs space-y-2">
                          <p className="text-[11px] font-bold text-red-800 flex items-center gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                            <span>{partnerDisplayName} mengajukan hapus arsip ini</span>
                          </p>
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isProcessingLogDelete}
                              onClick={() => handleCancelDeleteLog(log.id)}
                              className="text-xs h-7 px-2.5 rounded-lg"
                            >
                              Tolak
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              isLoading={isProcessingLogDelete}
                              onClick={() => handleApproveDeleteLog(log.id)}
                              className="text-xs h-7 px-2.5 rounded-lg font-bold"
                            >
                              Setujui Hapus
                            </Button>
                          </div>
                        </div>
                      )}

                      {isOpen && (
                        <div className="px-3.5 pb-3.5 border-t border-border">
                          <p className="text-xs text-appText whitespace-pre-wrap leading-relaxed mt-3">{log.agreement_text}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* ── PLEDGES TAB (JANJI & TAGIHAN DENDA) ──── */}
        {mainTab === "pledges" && (
          <div className="space-y-3.5">
            {/* 1. SEKSI TAGIHAN BELUM DIBAYAR (JIKA KAMU PUNYA UTANG) */}
            {totalMyDebt > 0 && (
              <div className="p-3.5 rounded-2xl bg-red-50/90 border border-red-300/80 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-7 w-7 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-red-700 uppercase tracking-wider">Tagihan Denda Kamu</p>
                      <p className="text-base font-bold text-red-950">
                        Rp {totalMyDebt.toLocaleString("id-ID")}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => openPaymentModal("debtor", totalMyDebt)}
                    className="text-xs h-8 px-3 rounded-xl font-bold bg-red-600 hover:bg-red-700 text-white shadow-2xs shrink-0"
                  >
                    Bayar
                  </Button>
                </div>

                <div className="pt-2 border-t border-red-200/70 space-y-1">
                  {myDebts.map((inv) => {
                    const rem = getRemaining(inv);
                    return (
                      <div key={inv.id} className="flex items-center justify-between text-xs py-0.5">
                        <span className="text-appText font-medium truncate">&ldquo;{inv.pledge_text}&rdquo;</span>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-red-800">Rp {rem.toLocaleString("id-ID")}</span>
                          {inv.paid_amount && inv.paid_amount > 0 ? (
                            <span className="text-[10px] text-appText-light block">
                              (sudah dicicil Rp {inv.paid_amount.toLocaleString("id-ID")})
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. SEKSI TAGIHAN YANG KAMU TAGIHKAN KE PASANGAN */}
            {totalReceivable > 0 && (
              <div className="p-3.5 rounded-2xl bg-sky-50/90 border border-sky-300/80 shadow-2xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-7 w-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                      <Coins className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-sky-700 uppercase tracking-wider truncate">
                        Tagihan Denda {partnerDisplayName}
                      </p>
                      <p className="text-base font-bold text-sky-950">
                        Rp {totalReceivable.toLocaleString("id-ID")}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openPaymentModal("creditor", totalReceivable)}
                    className="text-xs h-8 px-3 rounded-xl font-bold shadow-2xs shrink-0"
                  >
                    Catat Pembayaran
                  </Button>
                </div>

                {hasClaimedByPartner && (
                  <p className="text-[11px] text-green-700 font-semibold bg-green-100/80 px-2 py-0.5 rounded-lg flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{partnerDisplayName} mengklaim sudah transfer</span>
                  </p>
                )}

                <div className="pt-2 border-t border-sky-200/70 space-y-1">
                  {myReceivables.map((inv) => {
                    const rem = getRemaining(inv);
                    return (
                      <div key={inv.id} className="flex items-center justify-between text-xs py-0.5">
                        <span className="text-appText font-medium truncate">&ldquo;{inv.pledge_text}&rdquo;</span>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-sky-900">Rp {rem.toLocaleString("id-ID")}</span>
                          {inv.paid_amount && inv.paid_amount > 0 ? (
                            <span className="text-[10px] text-appText-light block">
                              (sudah dicicil Rp {inv.paid_amount.toLocaleString("id-ID")})
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Riwayat Denda Lunas Toggle */}
            {paidInvoices.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowPaidHistory(!showPaidHistory)}
                  className="inline-flex items-center gap-1.5 text-xs text-appText-light hover:text-appText font-medium"
                >
                  <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showPaidHistory ? "rotate-90" : ""}`} />
                  <span>Riwayat Denda Lunas ({paidInvoices.length})</span>
                </button>

                {showPaidHistory && (
                  <div className="mt-2 space-y-1.5">
                    {paidInvoices.map((inv) => (
                      <div key={inv.id} className="p-2.5 rounded-xl border border-border bg-surface flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-appText truncate">{inv.pledge_text}</p>
                          <p className="text-[10px] text-status-success font-bold flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Lunas • {inv.paid_at ? formatDateIndo(inv.paid_at) : "Selesai"}</span>
                          </p>
                        </div>
                        <span className="font-bold text-appText shrink-0">
                          Rp {inv.amount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Button Tambah Janji Baru */}
            {!showPledgeForm ? (
              <Button variant="secondary" size="sm" onClick={() => setShowPledgeForm(true)} className="w-full rounded-2xl text-xs gap-1.5">
                <Plus className="h-3.5 w-3.5" /><span>Tambah Janji Baru</span>
              </Button>
            ) : (
              <div className="p-3.5 rounded-2xl border border-border bg-surface shadow-2xs space-y-2.5">
                <p className="text-xs font-bold text-appText">Janji Baru</p>
                <div>
                  <label className="text-[11px] font-semibold text-appText-light mb-1 block">Isi Janji</label>
                  <textarea rows={2} value={pledgeText} onChange={(e) => setPledgeText(e.target.value)} placeholder="Tulis isi janji..." className="w-full rounded-xl border border-border p-2.5 text-xs text-appText focus:border-primary outline-none resize-none" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-appText-light mb-1 block">Konsekuensi / Denda</label>
                  <textarea rows={2} value={penaltyDesc} onChange={(e) => setPenaltyDesc(e.target.value)} placeholder="Tulis konsekuensi atau denda..." className="w-full rounded-xl border border-border p-2.5 text-xs text-appText focus:border-primary outline-none resize-none" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-appText-light mb-1 block">Nominal Denda (Rp)</label>
                  <Input value={penaltyAmount} onChange={(e) => setPenaltyAmount(e.target.value)} placeholder="Nominal (opsional)" type="number" className="rounded-xl text-xs h-9" />
                </div>
                <div className="flex gap-2 pt-0.5">
                  <Button variant="secondary" size="sm" onClick={() => { setShowPledgeForm(false); setPledgeText(""); setPenaltyDesc(""); setPenaltyAmount(""); }} className="rounded-xl text-xs flex-1">Batal</Button>
                  <Button variant="primary" size="sm" onClick={handleAddPledge} isLoading={isAddingPledge} disabled={!pledgeText.trim() || !penaltyDesc.trim()} className="rounded-xl text-xs flex-1 font-bold">Simpan Janji</Button>
                </div>
              </div>
            )}

            {/* DAFTAR JANJI BERSAMA */}
            <div className="space-y-2.5 pt-1">
              <p className="text-[11px] font-bold text-appText px-1">Daftar Janji Aktif ({pledges.length}):</p>

              {pledges.length === 0 ? (
                <div className="text-center py-10 rounded-2xl border border-dashed border-border bg-surface/50">
                  <ScrollText className="h-8 w-8 text-appText-light mx-auto mb-2 opacity-40" />
                  <p className="text-xs text-appText-light">Belum ada janji</p>
                </div>
              ) : (
                pledges.map((pledge) => {
                  const isDeleteRequestedByMe = pledge.delete_requested_by === profile?.id;
                  const isDeleteRequestedByPartner =
                    pledge.delete_requested_by && pledge.delete_requested_by !== profile?.id;

                  return (
                    <div key={pledge.id} className="p-3.5 rounded-2xl border border-border bg-surface shadow-2xs space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                            <ScrollText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-appText leading-snug">{pledge.pledge_text}</p>
                            <p className="text-[10px] text-appText-light mt-0.5">{formatDateIndo(pledge.created_at)}</p>
                          </div>
                        </div>

                        {/* Tombol Hapus (Ajukan) */}
                        {!pledge.delete_requested_by && (
                          <button
                            type="button"
                            onClick={() => handleInitiateDelete(pledge)}
                            className="text-appText-light hover:text-status-error p-1.5 transition-colors shrink-0"
                            title="Ajukan Hapus Janji"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Kotak Konsekuensi & Denda */}
                      <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <Coins className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <div className="min-w-0 flex items-baseline gap-1.5 flex-wrap">
                            {pledge.penalty_amount ? (
                              <span className="text-xs font-bold text-amber-900 shrink-0">
                                Rp {pledge.penalty_amount.toLocaleString("id-ID")}
                              </span>
                            ) : null}
                            <span className="text-xs text-amber-800 break-words leading-snug">
                              {pledge.penalty_amount ? `• ${pledge.penalty_description}` : pledge.penalty_description}
                            </span>
                          </div>
                        </div>

                        {/* Tombol Kirim Tagihan jika dilanggar */}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenInvoiceModal(pledge)}
                          className="text-[11px] h-7 px-2.5 rounded-lg w-full sm:w-auto justify-center shrink-0 font-bold border-amber-300 text-amber-900 hover:bg-amber-100 gap-1"
                        >
                          <Receipt className="h-3 w-3" />
                          <span>Kirim Tagihan</span>
                        </Button>
                      </div>

                      {/* Banner Status Pengajuan Hapus */}
                      {isDeleteRequestedByMe && (
                        <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-amber-800 flex items-center gap-1.5 min-w-0">
                            <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                            <span>Menunggu persetujuan {partnerDisplayName} untuk menghapus</span>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCancelDelete(pledge.id)}
                              className="text-[11px] font-bold text-status-error hover:underline"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}

                      {isDeleteRequestedByPartner && (
                        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs space-y-2">
                          <p className="text-[11px] font-bold text-red-800 flex items-center gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                            <span>{partnerDisplayName} mengajukan penghapusan janji ini</span>
                          </p>
                          <div className="flex items-center justify-end gap-2 pt-0.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleCancelDelete(pledge.id)}
                              className="text-xs h-7 px-2.5 rounded-lg"
                            >
                              Tolak
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleApproveDelete(pledge.id)}
                              className="text-xs h-7 px-2.5 rounded-lg font-bold"
                            >
                              Setujui Hapus
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ── MODAL: KIRIM TAGIHAN DENDA ──────────── */}
        <Modal
          isOpen={invoiceModalOpen}
          onClose={() => setInvoiceModalOpen(false)}
          title="Kirim Tagihan Denda"
          description="Kirim tagihan denda ke pasangan karena pelanggaran janji."
        >
          {selectedPledgeForInvoice && (
            <div className="space-y-3 pt-1">
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                <p className="text-[10px] font-bold text-amber-700 uppercase">Janji yang Dilanggar:</p>
                <p className="font-semibold text-amber-950 mt-0.5">&ldquo;{selectedPledgeForInvoice.pledge_text}&rdquo;</p>
                <p className="text-[11px] text-amber-800 mt-1">Denda: {selectedPledgeForInvoice.penalty_description}</p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-appText mb-1 block">
                  Nominal Tagihan (Rp)
                </label>
                <Input
                  value={invoiceAmountInput}
                  onChange={(e) => setInvoiceAmountInput(e.target.value)}
                  placeholder="Masukkan nominal"
                  type="number"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-appText mb-1 block">
                  Catatan Pelanggaran (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={invoiceNoteInput}
                  onChange={(e) => setInvoiceNoteInput(e.target.value)}
                  placeholder="Catatan singkat (opsional)..."
                  className="w-full rounded-xl border border-border p-2 text-xs text-appText focus:border-primary outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 pt-1 justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setInvoiceModalOpen(false)}
                  className="rounded-xl text-xs"
                >
                  Batal
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSendInvoice}
                  isLoading={isSendingInvoice}
                  className="rounded-xl text-xs font-bold gap-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  <Receipt className="h-3.5 w-3.5" />
                  <span>Kirim Tagihan</span>
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* ── MODAL: KONFIRMASI PENGAJUAN HAPUS JANJI ── */}
        <Modal
          isOpen={deletePledgeModalOpen}
          onClose={() => setDeletePledgeModalOpen(false)}
          title="Ajukan Hapus Janji?"
          description="Janji tidak bisa dihapus sepihak. Pasangan harus menyetujui agar janji ini resmi dihapus."
        >
          {selectedPledgeToDelete && (
            <div className="space-y-3 pt-1">
              <div className="p-2.5 rounded-xl bg-surface border border-border text-xs">
                <p className="font-semibold text-appText">&ldquo;{selectedPledgeToDelete.pledge_text}&rdquo;</p>
              </div>
              <p className="text-xs text-appText-light">
                Setelah diajukan, status akan menunggu persetujuan dari <span className="font-semibold text-appText">{partnerDisplayName}</span>.
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeletePledgeModalOpen(false)}
                  className="rounded-xl text-xs"
                >
                  Batal
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleConfirmRequestDelete}
                  className="rounded-xl text-xs font-bold"
                >
                  Ajukan Penghapusan
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* ── MODAL: BAYAR DENDA ──────────── */}
        <Modal
          isOpen={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          title={paymentRole === "debtor" ? "Bayar Denda" : "Catat Pembayaran"}
        >
          <div className="space-y-3 pt-1">
            <div className="p-3 rounded-xl bg-surface border border-border text-center space-y-0.5">
              <p className="text-[10px] font-bold text-appText-light uppercase tracking-wide">
                Total Sisa Denda
              </p>
              <p className="text-lg font-bold text-appText">
                Rp {(paymentRole === "debtor" ? totalMyDebt : totalReceivable).toLocaleString("id-ID")}
              </p>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-appText mb-1 block">
                Nominal (Rp)
              </label>
              <Input
                value={paymentAmountInput}
                onChange={(e) => setPaymentAmountInput(e.target.value)}
                placeholder="Masukkan nominal"
                type="number"
                className="rounded-xl text-xs h-9"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {paymentRole === "creditor" ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await handleMarkAllPaidDirectly();
                    setPaymentModalOpen(false);
                  }}
                  className="rounded-xl text-xs font-bold text-green-700 bg-green-50 border-green-300 hover:bg-green-100 h-8"
                >
                  Tandai Lunas
                </Button>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPaymentModalOpen(false)}
                  className="rounded-xl text-xs h-8"
                >
                  Batal
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleProcessPayment}
                  isLoading={isProcessingPayment}
                  className="rounded-xl text-xs font-bold h-8"
                >
                  {paymentRole === "debtor" ? "Kirim Konfirmasi" : "Simpan"}
                </Button>
              </div>
            </div>
          </div>
        </Modal>

        {/* ── MODALS LAINNYA ── */}
        <Modal isOpen={startModalOpen} onClose={() => setStartModalOpen(false)} title="Mulai Deep Talk" description="Apa topik yang ingin diselesaikan?">
          <form onSubmit={handleStartSession} className="space-y-3">
            <Input value={issueTopic} onChange={(e) => setIssueTopic(e.target.value)} placeholder="Tulis topik obrolan..." required className="rounded-xl text-xs" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setStartModalOpen(false)} className="rounded-xl text-xs">Batal</Button>
              <Button type="submit" variant="primary" size="sm" isLoading={isStarting} className="rounded-xl text-xs font-bold">Mulai</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={cancelModalOpen} onClose={() => setCancelModalOpen(false)} title="Batalkan Sesi?" description="Sesi ini akan ditutup tanpa disimpan.">
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setCancelModalOpen(false)} className="rounded-xl text-xs">Kembali</Button>
            <Button type="button" variant="danger" size="sm" onClick={handleCancelSession} isLoading={isCancelling} className="rounded-xl text-xs font-bold">Ya, Batalkan</Button>
          </div>
        </Modal>

        <Modal
          isOpen={deleteLogModalOpen}
          onClose={() => setDeleteLogModalOpen(false)}
          title="Ajukan Hapus Arsip?"
          description="Arsip tidak bisa dihapus sepihak. Pasangan harus menyetujui agar arsip ini dihapus."
        >
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDeleteLogModalOpen(false)}
              className="rounded-xl text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmRequestDeleteLog}
              isLoading={isProcessingLogDelete}
              className="rounded-xl text-xs font-bold"
            >
              Ajukan Hapus
            </Button>
          </div>
        </Modal>

      </div>
  );
}
