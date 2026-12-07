"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  getPreferences,
  addPreference,
  deletePreference,
  getPartnerNote,
  savePartnerNote,
} from "@/services/preferences";
import { CouplePreference } from "@/types/database";
import {
  ChevronLeft,
  Trash2,
  FileText,
  HeartHandshake,
  Heart,
  Frown,
  Save,
  Check,
  Eye,
  Edit3,
} from "lucide-react";
import {
  getCached,
  setCached,
  hasCached,
  notesCacheKey,
  NotesCacheData,
} from "@/lib/appCache";

export default function NotesPage() {
  const { couple, profile, partnerDisplayName } = useAuth();
  const toast = useToast();
  const initialNotes = couple?.id
    ? getCached<NotesCacheData>(notesCacheKey(couple.id, profile?.id))
    : undefined;

  // Main Tab: "notepad" (Catatan Bebas) vs "expectations" (Sikap & Harapan)
  const [mainTab, setMainTab] = useState<"notepad" | "expectations">("notepad");

  // Sub Tab for "expectations": "partner" (Hanya Baca) vs "me" (Bisa Kamu Tulis)
  const [expectationTab, setExpectationTab] = useState<"partner" | "me">("partner");

  // Notepad State
  const [notepadContent, setNotepadContent] = useState(initialNotes?.notepadContent ?? "");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  // Expectations State (Model 1)
  const [preferences, setPreferences] = useState<CouplePreference[]>(initialNotes?.preferences ?? []);
  const [isLoading, setIsLoading] = useState(
    Boolean(couple?.id && !hasCached(notesCacheKey(couple.id, profile?.id)))
  );

  // Inputs for "Dari Aku"
  const [likeInput, setLikeInput] = useState("");
  const [dislikeInput, setDislikeInput] = useState("");
  const [isSubmittingLike, setIsSubmittingLike] = useState(false);
  const [isSubmittingDislike, setIsSubmittingDislike] = useState(false);

  // Auto-save timer ref
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    const key = notesCacheKey(couple.id, profile?.id);
    if (!hasCached(key)) {
      setIsLoading(true);
    }
    try {
      const [prefsData, noteText] = await Promise.all([
        getPreferences(couple.id),
        getPartnerNote(couple.id, profile?.id),
      ]);
      setPreferences(prefsData);
      setNotepadContent(noteText);
      setHasUnsavedChanges(false);
      setCached<NotesCacheData>(key, {
        preferences: prefsData,
        notepadContent: noteText,
      });
    } catch (err: any) {
      toast.error(err?.message || "Gagal memuat catatan");
    } finally {
      setIsLoading(false);
    }
  }, [couple?.id, profile?.id, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!couple?.id) return;
    const coupleId = couple.id;
    const refreshPrefs = () => {
      getPreferences(coupleId)
        .then((prefsData) => {
          setPreferences(prefsData);
          const key = notesCacheKey(coupleId, profile?.id);
          const prev = getCached<NotesCacheData>(key);
          setCached<NotesCacheData>(key, {
            preferences: prefsData,
            notepadContent: prev?.notepadContent ?? "",
          });
        })
        .catch(() => {});
    };
    window.addEventListener("kala_notes_updated", refreshPrefs);
    return () => window.removeEventListener("kala_notes_updated", refreshPrefs);
  }, [couple?.id, profile?.id]);

  // Handle Notepad Change with Debounced Auto-save
  const handleNotepadChange = (newVal: string) => {
    setNotepadContent(newVal);
    setHasUnsavedChanges(true);

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      if (!couple?.id) return;
      try {
        setIsSavingNote(true);
        await savePartnerNote(couple.id, newVal, profile?.id);
        const key = notesCacheKey(couple.id, profile?.id);
        const prev = getCached<NotesCacheData>(key);
        setCached<NotesCacheData>(key, {
          preferences: prev?.preferences ?? [],
          notepadContent: newVal,
        });
        setHasUnsavedChanges(false);
        setLastSavedTime(
          new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        );
      } catch {
        // silent auto-save error
      } finally {
        setIsSavingNote(false);
      }
    }, 1500);
  };

  const handleManualSaveNote = async () => {
    if (!couple?.id) return;
    try {
      setIsSavingNote(true);
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      await savePartnerNote(couple.id, notepadContent, profile?.id);
      const key = notesCacheKey(couple.id, profile?.id);
      const prev = getCached<NotesCacheData>(key);
      setCached<NotesCacheData>(key, {
        preferences: prev?.preferences ?? [],
        notepadContent,
      });
      setHasUnsavedChanges(false);
      setLastSavedTime(
        new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      );
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan catatan");
    } finally {
      setIsSavingNote(false);
    }
  };

  // Expectations (Model 1) filtering
  const partnerLikes = preferences.filter(
    (p) => p.user_id !== profile?.id && p.type === "like"
  );
  const partnerDislikes = preferences.filter(
    (p) => p.user_id !== profile?.id && p.type === "dislike"
  );

  const myLikes = preferences.filter(
    (p) => p.user_id === profile?.id && p.type === "like"
  );
  const myDislikes = preferences.filter(
    (p) => p.user_id === profile?.id && p.type === "dislike"
  );

  const handleAddExpectation = async (type: "like" | "dislike") => {
    const text = type === "like" ? likeInput.trim() : dislikeInput.trim();
    if (!text) return;
    if (!couple?.id) return;

    if (type === "like") setIsSubmittingLike(true);
    else setIsSubmittingDislike(true);

    try {
      const newPref = await addPreference(couple.id, type, text, "partner", profile?.id);
      setPreferences((prev) => {
        const next = [newPref, ...prev];
        const key = notesCacheKey(couple.id, profile?.id);
        const cached = getCached<NotesCacheData>(key);
        setCached<NotesCacheData>(key, {
          preferences: next,
          notepadContent: cached?.notepadContent ?? notepadContent,
        });
        return next;
      });
      if (type === "like") setLikeInput("");
      else setDislikeInput("");
    } catch (err: any) {
      toast.error(err?.message || "Gagal menambah catatan");
    } finally {
      if (type === "like") setIsSubmittingLike(false);
      else setIsSubmittingDislike(false);
    }
  };

  const handleDeleteExpectation = async (id: string) => {
    try {
      await deletePreference(id);
      setPreferences((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (couple?.id) {
          const key = notesCacheKey(couple.id, profile?.id);
          const cached = getCached<NotesCacheData>(key);
          setCached<NotesCacheData>(key, {
            preferences: next,
            notepadContent: cached?.notepadContent ?? notepadContent,
          });
        }
        return next;
      });
    } catch (err: any) {
      toast.error(err?.message || "Gagal menghapus catatan");
    }
  };

  const partnerName = partnerDisplayName || "Pasangan";

  return (
      <div className="space-y-4 max-w-lg mx-auto pb-10">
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
            Catatan Kita
          </h1>
        </div>

        {/* Level 1: Switcher Utama (Notepad Bebas vs Sikap & Harapan) */}
        <div className="flex rounded-2xl bg-surface/80 p-1 border border-border/60 shadow-2xs gap-1">
          <button
            type="button"
            onClick={() => setMainTab("notepad")}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              mainTab === "notepad"
                ? "bg-primary text-white shadow-2xs"
                : "text-appText-light hover:text-appText"
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="truncate">Catatan {partnerName}</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab("expectations")}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              mainTab === "expectations"
                ? "bg-primary text-white shadow-2xs"
                : "text-appText-light hover:text-appText"
            }`}
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            <span className="truncate">Sikap &amp; Harapan</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: NOTEPAD BEBAS TENTANG PASANGAN (Model 2) */}
        {/* ======================================================== */}
        {mainTab === "notepad" && (
          <div className="space-y-3">
            {/* Context Status */}
            {(isSavingNote || hasUnsavedChanges || lastSavedTime) && (
              <div className="flex items-center justify-end px-1 text-xs font-medium">
                {isSavingNote ? (
                  <span className="text-primary flex items-center gap-1 text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-ping" />
                    Menyimpan...
                  </span>
                ) : hasUnsavedChanges ? (
                  <span className="text-amber-600 text-[11px]">Belum disimpan</span>
                ) : (
                  <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                    <Check className="h-3 w-3" />
                    Tersimpan {lastSavedTime}
                  </span>
                )}
              </div>
            )}

            {/* Notepad Textarea Card */}
            <div className="rounded-3xl border border-border/80 bg-surface shadow-2xs p-4 flex flex-col gap-3 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all">
              <textarea
                value={notepadContent}
                onChange={(e) => handleNotepadChange(e.target.value)}
                placeholder={`Tulis bebas tentang ${partnerName} di sini...\n\nContoh:\n- Ukuran sepatu: 38\n- Ukuran baju: M\n- Alergi: udang / seafood\n- Minuman favorit: matcha latte less sugar\n- Makanan yang gasuka: seledri & pare\n- Kopi favorit: kopi aren`}
                className="w-full min-h-[340px] resize-y bg-transparent text-xs sm:text-sm text-appText placeholder:text-appText-muted/60 leading-relaxed outline-none"
              />

              {/* Bottom Toolbar */}
              <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                <span className="text-[11px] text-appText-muted">
                  {notepadContent.length} karakter • {notepadContent.split(/\s+/).filter(Boolean).length} kata
                </span>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleManualSaveNote}
                  disabled={isSavingNote || !hasUnsavedChanges}
                  className="rounded-xl px-4 py-1.5 text-xs gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: SIKAP & HARAPAN BERDUA (Model 1) */}
        {/* ======================================================== */}
        {mainTab === "expectations" && (
          <div className="space-y-4">
            {/* Sub-Switcher: Dari Pasangan (Hanya Baca) vs Dari Aku (Bisa Tulis) */}
            <div className="flex items-center gap-2 px-0.5">
              <button
                type="button"
                onClick={() => setExpectationTab("partner")}
                className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 py-2 px-2 rounded-2xl text-xs font-medium border transition-all ${
                  expectationTab === "partner"
                    ? "bg-purple-50 border-purple-300/80 text-purple-800 font-semibold shadow-2xs"
                    : "bg-surface border-border/70 text-appText-light hover:text-appText"
                }`}
              >
                <Eye className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                <span className="truncate">Dari {partnerName}</span>
                <span className="text-[10px] bg-purple-100/70 text-purple-700 px-1.5 py-0.2 rounded-full font-bold shrink-0">
                  {partnerLikes.length + partnerDislikes.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setExpectationTab("me")}
                className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 py-2 px-2 rounded-2xl text-xs font-medium border transition-all ${
                  expectationTab === "me"
                    ? "bg-primary/10 border-primary/30 text-primary font-semibold shadow-2xs"
                    : "bg-surface border-border/70 text-appText-light hover:text-appText"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="truncate">Dari Aku</span>
                <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.2 rounded-full font-bold shrink-0">
                  {myLikes.length + myDislikes.length}
                </span>
              </button>
            </div>

            {/* SISI DARI PASANGAN (HANYA BACA / READ-ONLY) */}
            {expectationTab === "partner" && (
              <div className="space-y-3">
                {/* 1. Yang Disukai Pasangan */}
                <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 via-surface to-surface p-4 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <Heart className="h-4 w-4 fill-emerald-600" />
                      </div>
                      <h2 className="font-bold text-xs text-appText">
                        {partnerName} Suka Kalau Kamu...
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                      {partnerLikes.length}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {partnerLikes.length === 0 ? (
                      <p className="text-xs text-appText-muted text-center py-2.5 italic">
                        {partnerName} belum menambahkan hal yang disukai
                      </p>
                    ) : (
                      partnerLikes.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-2 p-2.5 rounded-2xl bg-surface/90 border border-emerald-100/80 text-xs"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                          <span className="text-appText break-words leading-relaxed">
                            {item.text}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 2. Yang Nggak Disukai Pasangan */}
                <div className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50/40 via-surface to-surface p-4 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                        <Frown className="h-4 w-4" />
                      </div>
                      <h2 className="font-bold text-xs text-appText">
                        {partnerName} Gasuka Kalau Kamu...
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-full">
                      {partnerDislikes.length}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {partnerDislikes.length === 0 ? (
                      <p className="text-xs text-appText-muted text-center py-2.5 italic">
                        {partnerName} belum menambahkan hal yang dihindari
                      </p>
                    ) : (
                      partnerDislikes.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start gap-2 p-2.5 rounded-2xl bg-surface/90 border border-rose-100/80 text-xs"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                          <span className="text-appText break-words leading-relaxed">
                            {item.text}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SISI DARI AKU (BISA KAMU TULIS UNTUK DIBACA PASANGAN) */}
            {expectationTab === "me" && (
              <div className="space-y-3">
                {/* 1. Hal yang Bikin Aku Senang */}
                <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 via-surface to-surface p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <Heart className="h-4 w-4 fill-emerald-600" />
                      </div>
                      <h2 className="font-bold text-xs text-appText">
                        Aku Suka Kalau Kamu...
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                      {myLikes.length}
                    </span>
                  </div>

                  {/* Form Tambah */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddExpectation("like");
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={likeInput}
                      onChange={(e) => setLikeInput(e.target.value)}
                      placeholder="Misal: Dielus kepalanya pas lagi capek..."
                      className="flex-1 min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-appText placeholder:text-appText-muted/70 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      disabled={!likeInput.trim() || isSubmittingLike}
                      className="shrink-0 rounded-xl px-3 text-xs bg-emerald-600 hover:bg-emerald-700"
                    >
                      Tambah
                    </Button>
                  </form>

                  <div className="space-y-1.5 pt-1">
                    {myLikes.length === 0 ? (
                      <p className="text-xs text-appText-muted text-center py-2 italic">
                        Belum ada catatan hal yang kamu sukai
                      </p>
                    ) : (
                      myLikes.map((item) => (
                        <div
                          key={item.id}
                          className="group flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-surface/90 border border-emerald-100/80 hover:border-emerald-200 transition-all text-xs"
                        >
                          <div className="flex items-start gap-2 flex-1 min-w-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                            <span className="text-appText break-words leading-relaxed">
                              {item.text}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpectation(item.id)}
                            className="text-appText-muted hover:text-status-error p-1 rounded-lg hover:bg-status-error/10 transition-colors shrink-0"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 2. Hal yang Bikin Aku Risih */}
                <div className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50/40 via-surface to-surface p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                        <Frown className="h-4 w-4" />
                      </div>
                      <h2 className="font-bold text-xs text-appText">
                        Aku Gasuka Kalau Kamu...
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-full">
                      {myDislikes.length}
                    </span>
                  </div>

                  {/* Form Tambah */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddExpectation("dislike");
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={dislikeInput}
                      onChange={(e) => setDislikeInput(e.target.value)}
                      placeholder="Misal: Dibalas chat cuma 'Y', dicuekin..."
                      className="flex-1 min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-appText placeholder:text-appText-muted/70 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500/30 transition-all"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      disabled={!dislikeInput.trim() || isSubmittingDislike}
                      className="shrink-0 rounded-xl px-3 text-xs bg-rose-600 hover:bg-rose-700"
                    >
                      Tambah
                    </Button>
                  </form>

                  <div className="space-y-1.5 pt-1">
                    {myDislikes.length === 0 ? (
                      <p className="text-xs text-appText-muted text-center py-2 italic">
                        Belum ada catatan hal yang kamu risihkan
                      </p>
                    ) : (
                      myDislikes.map((item) => (
                        <div
                          key={item.id}
                          className="group flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-surface/90 border border-rose-100/80 hover:border-rose-200 transition-all text-xs"
                        >
                          <div className="flex items-start gap-2 flex-1 min-w-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                            <span className="text-appText break-words leading-relaxed">
                              {item.text}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpectation(item.id)}
                            className="text-appText-muted hover:text-status-error p-1 rounded-lg hover:bg-status-error/10 transition-colors shrink-0"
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
            )}
          </div>
        )}
      </div>
  );
}
