"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import {
  getVaultFolders,
  createVaultFolder,
  getVaultItems,
  uploadVaultFile,
  getVaultMediaUrl,
  getPublicMediaUrl,
  deleteVaultItem,
  toggleHighlightVaultItem,
} from "@/services/vault";
import { VaultFolder, VaultItem } from "@/types/database";
import {
  Lock,
  Unlock,
  Plus,
  Upload,
  Folder,
  Trash2,
  Eye,
  Video,
  Image as ImageIcon,
  Shield,
  Star,
} from "lucide-react";

export default function VaultPage() {
  const { couple, profile, unlockWithPasscode } = useAuth();
  const [activeTab, setActiveTab] = useState<"public" | "hidden">("public");
  const [isHiddenUnlocked, setIsHiddenUnlocked] = useState(false);
  const [hiddenPasscodeModal, setHiddenPasscodeModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");

  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  // Upload modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [captionInput, setCaptionInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // New folder modal
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  // Media viewer modal
  const [viewingItem, setViewingItem] = useState<VaultItem | null>(null);
  const [viewingUrl, setViewingUrl] = useState<string>("");

  const toast = useToast();

  const loadFolders = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const f = await getVaultFolders(couple.id);
      setFolders(f);
    } catch (err) {
      console.error(err);
    }
  }, [couple?.id]);

  const loadItems = useCallback(async () => {
    if (!couple?.id) return;
    const isHidden = activeTab === "hidden";
    if (isHidden && !isHiddenUnlocked) return;

    setIsLoadingItems(true);
    try {
      const data = await getVaultItems(couple.id, selectedFolderId, isHidden);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingItems(false);
    }
  }, [couple?.id, activeTab, isHiddenUnlocked, selectedFolderId]);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleTabSwitch = (tab: "public" | "hidden") => {
    if (tab === "hidden" && !isHiddenUnlocked) {
      setHiddenPasscodeModal(true);
      return;
    }
    setActiveTab(tab);
    setSelectedFolderId(null);
  };

  const handleUnlockHidden = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.passcode_hash) {
      setIsHiddenUnlocked(true);
      setActiveTab("hidden");
      setHiddenPasscodeModal(false);
      return;
    }

    const isValid = await unlockWithPasscode(passcodeInput);
    if (isValid) {
      setIsHiddenUnlocked(true);
      setActiveTab("hidden");
      setHiddenPasscodeModal(false);
      setPasscodeInput("");
      toast.success("Hidden Vault berhasil dibuka.");
    } else {
      toast.error("Passcode salah.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadFile(file);
      setUploadPreview(URL.createObjectURL(file));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !couple?.id) return;

    setIsUploading(true);
    try {
      const isHidden = activeTab === "hidden";
      await uploadVaultFile(
        uploadFile,
        couple.id,
        selectedFolderId,
        isHidden,
        captionInput
      );
      toast.success("Foto/video berhasil disimpan ke Vault!");
      setUploadModalOpen(false);
      setUploadFile(null);
      setUploadPreview(null);
      setCaptionInput("");
      loadItems();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah file";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !couple?.id) return;

    setIsCreatingFolder(true);
    try {
      await createVaultFolder(couple.id, newFolderName, activeTab === "hidden");
      toast.success("Folder baru berhasil dibuat!");
      setNewFolderModalOpen(false);
      setNewFolderName("");
      loadFolders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal membuat folder";
      toast.error(msg);
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const openItemViewer = async (item: VaultItem) => {
    setViewingItem(item);
    const url = await getVaultMediaUrl(item.file_path, item.is_hidden);
    setViewingUrl(url);
  };

  const handleDeleteItem = async (item: VaultItem) => {
    if (!confirm("Apakah Anda yakin ingin menghapus kenangan ini?")) return;
    try {
      await deleteVaultItem(item.id, item.file_path, item.is_hidden);
      toast.success("Item berhasil dihapus.");
      setViewingItem(null);
      loadItems();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus";
      toast.error(msg);
    }
  };

  const handleToggleHighlight = async (item: VaultItem) => {
    const nextState = !item.is_highlight;
    try {
      await toggleHighlightVaultItem(item.id, nextState);
      item.is_highlight = nextState;
      setItems([...items]);
      if (viewingItem && viewingItem.id === item.id) {
        setViewingItem({ ...viewingItem, is_highlight: nextState });
      }
      toast.success(
        nextState
          ? "Ditambahkan ke sorotan Beranda"
          : "Dihapus dari sorotan Beranda"
      );
    } catch {
      toast.error("Gagal mengubah sorotan foto");
    }
  };

  const currentFolders = folders.filter((f) => f.is_hidden === (activeTab === "hidden"));

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Top Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-appText">Private Vault</h1>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center p-1 rounded-lg bg-surface border border-border self-start">
            <button
              onClick={() => handleTabSwitch("public")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "public"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              Folder Bersama
            </button>
            <button
              onClick={() => handleTabSwitch("hidden")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === "hidden"
                  ? "bg-primary text-white shadow-xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              {isHiddenUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>Hidden Vault</span>
            </button>
          </div>
        </div>

        {/* Action Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          {/* Folders List */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 max-w-full">
            <button
              onClick={() => setSelectedFolderId(null)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedFolderId === null
                  ? "bg-primary text-white"
                  : "bg-surface border border-border text-appText-light hover:text-appText"
              }`}
            >
              Semua Foto
            </button>
            {currentFolders.map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFolderId(f.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedFolderId === f.id
                    ? "bg-primary text-white"
                    : "bg-surface border border-border text-appText-light hover:text-appText"
                }`}
              >
                <Folder className="h-3 w-3" />
                <span>{f.name}</span>
              </button>
            ))}
            <button
              onClick={() => setNewFolderModalOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
              title="Buat Folder Baru"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Folder Baru</span>
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setUploadModalOpen(true)}
            className="gap-1.5 text-xs ml-auto"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Unggah Kenangan</span>
          </Button>
        </div>

        {/* Media Grid */}
        {isLoadingItems ? (
          <Spinner size="lg" label="Memuat kenangan..." />
        ) : items.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-xl border border-dashed border-border bg-surface/50">
            <div className="h-12 w-12 rounded-full bg-secondary/30 text-primary flex items-center justify-center mx-auto mb-3">
              <ImageIcon className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-appText">Belum Ada Kenangan</h3>
            <p className="text-xs text-appText-light mt-1 max-w-sm mx-auto">
              {activeTab === "hidden"
                ? "Hidden Vault Anda masih kosong. Foto atau video di sini hanya dapat dilihat oleh Anda sendiri."
                : "Mulai simpan momen manis berdua. Unggah foto pertama kalian ke folder ini!"}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setUploadModalOpen(true)}
              className="mt-4 gap-1.5"
            >
              <Upload className="h-4 w-4" />
              <span>Unggah Sekarang</span>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => openItemViewer(item)}
                className="group relative aspect-square rounded-lg bg-surface border border-border overflow-hidden cursor-pointer shadow-xs hover:shadow-md transition-all"
              >
                {item.file_type === "video" ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-white">
                    <Video className="h-8 w-8 text-accent mb-1" />
                    <span className="text-[10px] text-gray-300">Video</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getPublicMediaUrl(item.file_path)}
                    alt={item.caption || "Kenangan"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                )}

                {/* Highlight Badge */}
                {item.is_highlight && activeTab === "public" && (
                  <div
                    className="absolute top-1.5 left-1.5 h-6 w-6 rounded-full bg-black/60 backdrop-blur-md text-amber-300 flex items-center justify-center shadow-xs z-10"
                    title="Foto Sorotan Beranda"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-300" />
                  </div>
                )}

                {/* Overlay hover */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Eye className="h-6 w-6" />
                </div>

                {item.caption && (
                  <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-[11px] text-white truncate">
                    {item.caption}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Modal: Passcode re-auth for Hidden Vault */}
        <Modal
          isOpen={hiddenPasscodeModal}
          onClose={() => setHiddenPasscodeModal(false)}
          title="Buka Hidden Vault"
          description="Masukkan 6-digit passcode Anda untuk mengakses folder privat rahasia."
        >
          <form onSubmit={handleUnlockHidden} className="space-y-4">
            <Input
              type="password"
              maxLength={6}
              placeholder="••••••"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value.replace(/\D/g, ""))}
              className="text-center font-mono text-2xl tracking-widest"
              autoFocus
              required
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setHiddenPasscodeModal(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Buka
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal: Upload Media */}
        <Modal
          isOpen={uploadModalOpen}
          onClose={() => {
            setUploadModalOpen(false);
            setUploadPreview(null);
            setUploadFile(null);
          }}
          title={activeTab === "hidden" ? "Unggah ke Hidden Vault" : "Unggah Kenangan Bersama"}
          description="Pilih foto atau video pendek untuk disimpan ke dalam arsip privat."
        >
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                required
                className="w-full text-sm text-appText file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
            </div>

            {uploadPreview && (
              <div className="relative aspect-video rounded-lg overflow-hidden bg-black/5 border border-border">
                {uploadFile?.type.startsWith("video") ? (
                  <video src={uploadPreview} className="w-full h-full object-contain" controls />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={uploadPreview} alt="Pratinjau" className="w-full h-full object-contain" />
                )}
              </div>
            )}

            <Input
              label="Catatan / Caption (Opsional)"
              placeholder="Ceritakan tentang momen ini..."
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setUploadModalOpen(false)}
                disabled={isUploading}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isUploading}
              >
                Simpan ke Vault
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal: Create Folder */}
        <Modal
          isOpen={newFolderModalOpen}
          onClose={() => setNewFolderModalOpen(false)}
          title="Buat Folder Baru"
          description="Beri nama folder untuk mengelompokkan foto & video."
        >
          <form onSubmit={handleCreateFolder} className="space-y-4">
            <Input
              label="Nama Folder"
              placeholder="Contoh: Liburan Bali, Kencan Pertama"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              required
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setNewFolderModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isCreatingFolder}
              >
                Buat Folder
              </Button>
            </div>
          </form>
        </Modal>

        {/* Modal: Fullscreen Media Viewer */}
        <Modal
          isOpen={!!viewingItem}
          onClose={() => setViewingItem(null)}
          title={viewingItem?.caption || "Kenangan Vault"}
          maxWidth="lg"
        >
          {viewingItem && (
            <div className="space-y-3">
              <div className="relative max-h-[70vh] rounded-lg overflow-hidden bg-black flex items-center justify-center">
                {viewingItem.file_type === "video" ? (
                  <video src={viewingUrl} controls className="max-h-[65vh] w-full" autoPlay />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewingUrl || "/icons/icon.svg"}
                    alt={viewingItem.caption || "Kenangan"}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                )}
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-appText-light pt-2">
                <div className="flex items-center gap-2">
                  <span>
                    Diunggah: {new Date(viewingItem.created_at).toLocaleDateString("id-ID")}
                  </span>
                  {activeTab === "public" && viewingItem.file_type === "image" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleToggleHighlight(viewingItem)}
                      className="text-xs h-7 px-2.5 gap-1"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          viewingItem.is_highlight
                            ? "text-amber-400 fill-amber-400"
                            : "text-appText-light"
                        }`}
                      />
                      <span>
                        {viewingItem.is_highlight
                          ? "Sorotan Beranda Aktif"
                          : "Jadikan Sorotan"}
                      </span>
                    </Button>
                  )}
                </div>
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() => handleDeleteItem(viewingItem)}
                  className="text-status-error hover:text-red-700 flex items-center gap-1"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus</span>
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}

