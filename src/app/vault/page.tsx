"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { AppShell } from "@/components/shared/AppShell";
import { Button } from "@/components/ui/Button";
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
import { formatDateIndo } from "@/lib/utils";
import {
  Lock,
  Unlock,
  Plus,
  Folder,
  Trash2,
  Video,
  Image as ImageIcon,
  Heart,
  ChevronLeft,
  X,
  UploadCloud,
  FolderPlus,
  Users,
} from "lucide-react";

type VaultTab = "all" | "favorites" | "videos" | "albums" | "hidden";

export default function VaultPage() {
  const { couple, profile, partner, partnerDisplayName, unlockWithPasscode } = useAuth();
  const [activeTab, setActiveTab] = useState<VaultTab>("all");

  // Hidden Vault unlock state
  const [isHiddenUnlocked, setIsHiddenUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);

  // Data
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<VaultFolder | null>(null);
  const [publicItems, setPublicItems] = useState<VaultItem[]>([]);
  const [hiddenItems, setHiddenItems] = useState<VaultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Upload modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([]);
  const [captionInput, setCaptionInput] = useState("");
  const [targetFolderId, setTargetFolderId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // New folder modal
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  // iOS-style Fullscreen Viewer
  const [viewingItem, setViewingItem] = useState<VaultItem | null>(null);
  const [viewingUrl, setViewingUrl] = useState<string>("");

  const toast = useToast();

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    setIsLoading(true);
    try {
      const [allFolders, allPublic] = await Promise.all([
        getVaultFolders(couple.id),
        getVaultItems(couple.id, null, false),
      ]);
      setFolders(allFolders);
      setPublicItems(allPublic);

      if (isHiddenUnlocked) {
        const allHidden = await getVaultItems(couple.id, null, true);
        setHiddenItems(allHidden);
      }
    } catch (err) {
      console.error("Error loading vault data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [couple?.id, isHiddenUnlocked]);

  useEffect(() => {
    loadData();
    window.addEventListener("kala_vault_updated", loadData);
    return () => window.removeEventListener("kala_vault_updated", loadData);
  }, [loadData]);

  // Tab switch
  const handleTabSwitch = (tab: VaultTab) => {
    setActiveTab(tab);
    setSelectedFolder(null);
    if (tab === "hidden" && !isHiddenUnlocked) {
      setPasscodeInput("");
    }
  };

  // Unlock hidden vault
  const handleUnlockHidden = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.passcode_hash) {
      setIsHiddenUnlocked(true);
      return;
    }

    setIsUnlocking(true);
    try {
      const isValid = await unlockWithPasscode(passcodeInput);
      if (isValid) {
        setIsHiddenUnlocked(true);
        setPasscodeInput("");
        toast.success("Hidden Vault dibuka.");
        if (couple?.id) {
          const allHidden = await getVaultItems(couple.id, null, true);
          setHiddenItems(allHidden);
        }
      } else {
        toast.error("Passcode salah.");
      }
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleLockHidden = () => {
    setIsHiddenUnlocked(false);
    setActiveTab("all");
    toast.success("Hidden Vault dikunci kembali.");
  };

  // Upload handler (mendukung multiple files foto & video)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setUploadFiles(files);
      setUploadPreviews(files.map((f) => URL.createObjectURL(f)));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0 || !couple?.id) return;

    setIsUploading(true);
    try {
      const isHidden = activeTab === "hidden";
      const folderToUse = isHidden ? null : targetFolderId || selectedFolder?.id || null;

      for (const file of uploadFiles) {
        await uploadVaultFile(file, couple.id, folderToUse, isHidden, captionInput.trim());
      }

      toast.success(
        uploadFiles.length > 1
          ? `${uploadFiles.length} item berhasil disimpan ke album!`
          : "Item berhasil disimpan ke Kenangan!"
      );
      setUploadModalOpen(false);
      setUploadFiles([]);
      setUploadPreviews([]);
      setCaptionInput("");
      setTargetFolderId(null);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  // Create folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !couple?.id) return;

    setIsCreatingFolder(true);
    try {
      await createVaultFolder(couple.id, newFolderName, false);
      toast.success(`Album "${newFolderName.trim()}" dibuat!`);
      setNewFolderModalOpen(false);
      setNewFolderName("");
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal membuat album";
      toast.error(msg);
    } finally {
      setIsCreatingFolder(false);
    }
  };

  // Open item in viewer
  const openViewer = async (item: VaultItem) => {
    setViewingItem(item);
    const url = await getVaultMediaUrl(item.file_path, item.is_hidden);
    setViewingUrl(url);
  };

  // Toggle Highlight
  const handleToggleHighlight = async (item: VaultItem) => {
    const nextState = !item.is_highlight;
    try {
      await toggleHighlightVaultItem(item.id, nextState);
      item.is_highlight = nextState;
      setPublicItems([...publicItems]);
      if (viewingItem && viewingItem.id === item.id) {
        setViewingItem({ ...viewingItem, is_highlight: nextState });
      }
      toast.success(nextState ? "Ditambahkan ke Favorit ❤️" : "Dihapus dari Favorit");
    } catch {
      toast.error("Gagal mengubah sorotan");
    }
  };

  // Delete item
  const handleDeleteItem = async (item: VaultItem) => {
    if (!confirm("Hapus foto ini dari Kenangan?")) return;
    try {
      await deleteVaultItem(item.id, item.file_path, item.is_hidden);
      toast.success("Foto dihapus.");
      setViewingItem(null);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus";
      toast.error(msg);
    }
  };

  // Check if favorites or videos exist
  const hasFavorites = publicItems.some((i) => i.is_highlight);
  const hasVideos = publicItems.some((i) => i.file_type === "video");

  // Fallback if active filter tab has no items
  useEffect(() => {
    if (activeTab === "favorites" && !hasFavorites) {
      setActiveTab("all");
    } else if (activeTab === "videos" && !hasVideos) {
      setActiveTab("all");
    }
  }, [activeTab, hasFavorites, hasVideos]);

  // Computed displayed items
  let currentDisplayedItems: VaultItem[] = [];
  if (activeTab === "hidden") {
    currentDisplayedItems = hiddenItems;
  } else if (selectedFolder) {
    currentDisplayedItems = publicItems.filter((i) => i.folder_id === selectedFolder.id);
  } else if (activeTab === "favorites") {
    currentDisplayedItems = publicItems.filter((i) => i.is_highlight);
  } else if (activeTab === "videos") {
    currentDisplayedItems = publicItems.filter((i) => i.file_type === "video");
  } else {
    currentDisplayedItems = publicItems;
  }

  const publicFolders = folders.filter((f) => !f.is_hidden);

  const photoCount = currentDisplayedItems.filter((i) => i.file_type !== "video").length;
  const videoCount = currentDisplayedItems.filter((i) => i.file_type === "video").length;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-3 pb-8">
        {/* iOS-Style Top Bar */}
        <div className="flex items-center justify-between pt-1">
          {selectedFolder ? (
            <button
              onClick={() => setSelectedFolder(null)}
              className="flex items-center gap-1 text-primary text-sm font-medium active:opacity-70 transition-opacity cursor-pointer -ml-1"
            >
              <ChevronLeft className="h-5 w-5" />
              <span>Album</span>
            </button>
          ) : (
            <h1 className="text-2xl font-bold tracking-tight text-appText">Kenangan</h1>
          )}

          <div className="flex items-center gap-2">
            {activeTab === "hidden" && isHiddenUnlocked && (
              <button
                onClick={handleLockHidden}
                className="text-xs px-2.5 py-1 rounded-full bg-surface-muted text-appText-light hover:text-appText flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Lock className="h-3 w-3" />
                <span>Kunci</span>
              </button>
            )}

            <button
              onClick={() => {
                if (activeTab === "albums" && !selectedFolder) {
                  setNewFolderModalOpen(true);
                } else {
                  setUploadModalOpen(true);
                }
              }}
              title={activeTab === "albums" && !selectedFolder ? "Buat Album Baru" : "Tambah Foto"}
              className="h-8 w-8 rounded-full bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-2xs"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Selected Album Title (if drilled down) */}
        {selectedFolder && (
          <div className="flex items-center justify-between pb-1">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                <Users className="h-3 w-3" />
                <span>Album Bersama</span>
              </div>
              <h2 className="text-xl font-bold text-appText">{selectedFolder.name}</h2>
              <p className="text-xs text-appText-light">
                {currentDisplayedItems.length} momen tersimpan • Dibagikan berdua
              </p>
            </div>
            <button
              onClick={() => {
                setTargetFolderId(selectedFolder.id);
                setUploadModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover active:scale-95 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>
        )}

        {/* iOS Segmented Control (only when not inside a folder) */}
        {!selectedFolder && (
          <div className="p-1 bg-surface-muted/80 rounded-2xl flex max-w-md mx-auto shadow-2xs border border-border/40 gap-1 overflow-x-auto no-scrollbar">
            <button
              onClick={() => handleTabSwitch("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 sm:flex-1 cursor-pointer ${
                activeTab === "all"
                  ? "bg-surface text-appText shadow-2xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              Semua
            </button>

            {hasFavorites && (
              <button
                onClick={() => handleTabSwitch("favorites")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 sm:flex-1 flex items-center justify-center gap-1 cursor-pointer ${
                  activeTab === "favorites"
                    ? "bg-surface text-appText shadow-2xs"
                    : "text-appText-light hover:text-appText"
                }`}
              >
                <Heart className="h-3 w-3 text-accent fill-accent" />
                <span>Favorit</span>
              </button>
            )}

            {hasVideos && (
              <button
                onClick={() => handleTabSwitch("videos")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 sm:flex-1 flex items-center justify-center gap-1 cursor-pointer ${
                  activeTab === "videos"
                    ? "bg-surface text-appText shadow-2xs"
                    : "text-appText-light hover:text-appText"
                }`}
              >
                <Video className="h-3 w-3" />
                <span>Video</span>
              </button>
            )}

            <button
              onClick={() => handleTabSwitch("albums")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 sm:flex-1 cursor-pointer ${
                activeTab === "albums"
                  ? "bg-surface text-appText shadow-2xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              Album
            </button>

            <button
              onClick={() => handleTabSwitch("hidden")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 sm:flex-1 flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === "hidden"
                  ? "bg-surface text-appText shadow-2xs"
                  : "text-appText-light hover:text-appText"
              }`}
            >
              {isHiddenUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              <span>Terkunci</span>
            </button>
          </div>
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="py-12 flex justify-center">
            <Spinner size="md" />
          </div>
        )}

        {/* TAB: SEMUA / FAVORIT / VIDEO (Grid 3-Kolom Apple Photos) & DRILL-DOWN ALBUM */}
        {!isLoading &&
          (activeTab === "all" ||
            activeTab === "favorites" ||
            activeTab === "videos" ||
            selectedFolder) && (
            <div>
              {currentDisplayedItems.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 text-primary">
                    <FolderPlus className="h-7 w-7" />
                  </div>
                  <p className="text-base font-bold text-appText">
                    {selectedFolder
                      ? `Album "${selectedFolder.name}" Masih Kosong`
                      : activeTab === "favorites"
                      ? "Belum Ada Favorit"
                      : activeTab === "videos"
                      ? "Belum Ada Video"
                      : "Belum Ada Foto"}
                  </p>
                  <p className="text-xs text-appText-light mt-1 mb-5 max-w-xs mx-auto leading-relaxed">
                    {selectedFolder
                      ? `Kamu maupun ${partnerDisplayName || "pasanganmu"} bisa menyimpan foto dan video kenangan manis ke album bersama ini.`
                      : activeTab === "favorites"
                      ? "Buka foto dan sentuh love ❤️ untuk memasukkannya ke Favorit."
                      : activeTab === "videos"
                      ? "Unggah video kenangan manis berdua."
                      : "Sentuh tanda + di kanan atas untuk menyimpan momen berdua."}
                  </p>
                  {activeTab !== "favorites" && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        if (selectedFolder) setTargetFolderId(selectedFolder.id);
                        setUploadModalOpen(true);
                      }}
                      className="text-xs gap-1.5 px-4 py-2 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{selectedFolder ? "Unggah ke Album Ini" : "Unggah Sekarang"}</span>
                    </Button>
                  )}
                </div>
              ) : (
                <div>
                  {/* 3-Column Apple Photos Square Grid */}
                  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
                    {currentDisplayedItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => openViewer(item)}
                        className="group relative aspect-square bg-surface-muted cursor-pointer overflow-hidden select-none active:opacity-85 transition-opacity"
                      >
                        {item.file_type === "video" ? (
                          <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-white">
                            <Video className="h-6 w-6 text-white/80" />
                            <span className="absolute bottom-1 right-1 text-[9px] bg-black/60 px-1 rounded text-white font-mono">
                              VID
                            </span>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getPublicMediaUrl(item.file_path)}
                            alt={item.caption || "Foto"}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        )}

                        {/* Highlight Heart Indicator */}
                        {item.is_highlight && (
                          <div className="absolute top-1 left-1 h-5 w-5 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center">
                            <Heart className="h-3 w-3 text-accent fill-accent" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Apple Photos Count Footer */}
                  <div className="text-center py-6 text-[11px] text-appText-light font-medium">
                    {activeTab === "favorites"
                      ? `${currentDisplayedItems.length} Foto Favorit`
                      : activeTab === "videos"
                      ? `${currentDisplayedItems.length} Video`
                      : `${photoCount} Foto${videoCount > 0 ? `, ${videoCount} Video` : ""}`}
                  </div>
                </div>
              )}
            </div>
          )}

        {/* TAB 2: ALBUMS (Apple Albums Grid) */}
        {!isLoading && activeTab === "albums" && !selectedFolder && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {/* Folder Tiles */}
              {publicFolders.map((f) => {
                const folderItems = publicItems.filter((i) => i.folder_id === f.id);
                const coverItem = folderItems[0];
                const coverUrl = coverItem ? getPublicMediaUrl(coverItem.file_path) : null;

                return (
                  <div
                    key={f.id}
                    onClick={() => setSelectedFolder(f)}
                    className="group cursor-pointer select-none active:scale-98 transition-transform"
                  >
                    <div className="aspect-square overflow-hidden bg-surface-muted border border-border/60 shadow-2xs relative">
                      {coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverUrl}
                          alt={f.name}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-appText-light/50">
                          <Folder className="h-10 w-10 stroke-[1.5]" />
                        </div>
                      )}
                    </div>
                    <div className="pt-1.5 px-0.5">
                      <p className="text-sm font-semibold text-appText truncate">{f.name}</p>
                      <p className="text-[11px] text-appText-light">{folderItems.length} item • Bersama</p>
                    </div>
                  </div>
                );
              })}

              {/* Add Album Tile */}
              <div
                onClick={() => setNewFolderModalOpen(true)}
                className="group cursor-pointer select-none active:scale-98 transition-transform"
              >
                <div className="aspect-square border-2 border-dashed border-border/80 hover:border-primary/50 flex flex-col items-center justify-center text-appText-light group-hover:text-primary transition-colors bg-surface/50">
                  <FolderPlus className="h-8 w-8 mb-1" />
                  <span className="text-xs font-semibold">Album Baru</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TERKUNCI (Apple Locked Hidden Vault) */}
        {!isLoading && activeTab === "hidden" && (
          <div>
            {!isHiddenUnlocked ? (
              <div className="max-w-xs mx-auto py-16 text-center space-y-4">
                <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
                  <Lock className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-appText">Album Ini Terkunci</h3>
                  <p className="text-xs text-appText-light mt-1">
                    Masukkan passcode 6-digit akun Anda untuk melihat foto privat.
                  </p>
                </div>

                <form onSubmit={handleUnlockHidden} className="space-y-3 pt-2">
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="••••••"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value.replace(/\D/g, ""))}
                    className="w-full text-center font-mono text-2xl tracking-widest bg-surface-muted/60 border border-border/80 rounded-xl py-2 text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
                    autoFocus
                    required
                  />
                  <Button type="submit" variant="primary" size="sm" isLoading={isUnlocking} className="w-full text-xs">
                    Buka Album
                  </Button>
                </form>
              </div>
            ) : (
              <div>
                {hiddenItems.length === 0 ? (
                  <div className="text-center py-20 px-4">
                    <p className="text-sm font-semibold text-appText">Hidden Vault Kosong</p>
                    <p className="text-xs text-appText-light mt-0.5 mb-4">
                      Foto di sini hanya dapat dilihat oleh kamu sendiri.
                    </p>
                    <Button size="sm" variant="secondary" onClick={() => setUploadModalOpen(true)} className="text-xs">
                      Unggah Foto Pribadi
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
                      {hiddenItems.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => openViewer(item)}
                          className="relative aspect-square bg-surface-muted cursor-pointer overflow-hidden active:opacity-85 transition-opacity"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getPublicMediaUrl(item.file_path)}
                            alt={item.caption || "Privat"}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="text-center py-6 text-[11px] text-appText-light font-medium">
                      {hiddenItems.length} Foto Pribadi
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODAL: Upload Foto / Video */}
        <Modal
          isOpen={uploadModalOpen}
          onClose={() => {
            setUploadModalOpen(false);
            setUploadPreviews([]);
            setUploadFiles([]);
          }}
          title={
            activeTab === "hidden"
              ? "Simpan ke Album Terkunci"
              : selectedFolder
              ? `Unggah ke Album "${selectedFolder.name}"`
              : "Simpan ke Kenangan"
          }
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setUploadModalOpen(false)}
                disabled={isUploading}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleUploadSubmit}
                isLoading={isUploading}
                disabled={uploadFiles.length === 0}
                className="text-xs"
              >
                Simpan
              </Button>
            </div>
          }
        >
          <div className="space-y-3 py-1">
            {/* Folder context indicator */}
            {selectedFolder && (
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20 text-xs text-primary">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span className="font-semibold truncate">Album Bersama: {selectedFolder.name}</span>
              </div>
            )}

            <label className="flex flex-col items-center justify-center aspect-video rounded-xl border-2 border-dashed border-border/80 hover:border-primary/60 cursor-pointer overflow-hidden bg-surface-muted/40 transition-colors relative">
              {uploadPreviews.length > 0 ? (
                uploadPreviews.length === 1 ? (
                  uploadFiles[0]?.type.startsWith("video") ? (
                    <video src={uploadPreviews[0]} className="w-full h-full object-contain" controls />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={uploadPreviews[0]} alt="Pratinjau" className="w-full h-full object-contain" />
                  )
                ) : (
                  <div className="grid grid-cols-3 gap-1 p-2 w-full h-full overflow-y-auto">
                    {uploadPreviews.map((p, idx) => (
                      <div key={idx} className="aspect-square bg-black rounded overflow-hidden">
                        {uploadFiles[idx]?.type.startsWith("video") ? (
                          <div className="w-full h-full flex items-center justify-center bg-neutral-800 text-white">
                            <Video className="h-5 w-5" />
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="text-center p-4">
                  <UploadCloud className="h-8 w-8 text-primary/70 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-appText">Sentuh untuk pilih foto / video</p>
                  <p className="text-[10px] text-appText-light mt-0.5">Bisa pilih foto &amp; video sekaligus</p>
                </div>
              )}
              <input type="file" accept="image/*,video/*" multiple onChange={handleFileChange} className="hidden" />
            </label>

            <input
              type="text"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="Tulis cerita singkat momen ini... (opsional)"
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-xs text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
            />

            {/* Target Album Selection (when not in hidden mode and not already inside a folder) */}
            {activeTab !== "hidden" && publicFolders.length > 0 && !selectedFolder && (
              <div className="pt-1">
                <p className="text-[11px] text-appText-light mb-1">Pilih Album:</p>
                <div className="flex gap-1.5 overflow-x-auto py-1">
                  <button
                    type="button"
                    onClick={() => setTargetFolderId(null)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      targetFolderId === null
                        ? "bg-primary text-white"
                        : "bg-surface-muted text-appText-light"
                    }`}
                  >
                    Semua Foto
                  </button>
                  {publicFolders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTargetFolderId(f.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                        targetFolderId === f.id
                          ? "bg-primary text-white"
                          : "bg-surface-muted text-appText-light"
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>

        {/* MODAL: Buat Album Baru */}
        <Modal
          isOpen={newFolderModalOpen}
          onClose={() => setNewFolderModalOpen(false)}
          title="Album Baru"
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setNewFolderModalOpen(false)}
                disabled={isCreatingFolder}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleCreateFolder}
                isLoading={isCreatingFolder}
                disabled={!newFolderName.trim()}
                className="text-xs"
              >
                Buat Album
              </Button>
            </div>
          }
        >
          <div className="py-2">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nama Album (misal: Liburan Bali)"
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
              autoFocus
            />
          </div>
        </Modal>

        {/* iOS-STYLE FULLSCREEN MEDIA VIEWER */}
        {viewingItem && (
          <div className="fixed inset-0 z-50 bg-black/95 text-white flex flex-col justify-between select-none animate-in fade-in duration-150">
            {/* Top Bar */}
            <div className="flex items-center justify-between p-4 pt-safe">
              <button
                onClick={() => setViewingItem(null)}
                className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-center">
                <p className="text-xs font-semibold text-white/90">
                  {formatDateIndo(viewingItem.created_at)}
                </p>
                <p className="text-[10px] text-white/60">
                  {viewingItem.uploader_id === profile?.id
                    ? "Diunggah oleh Kamu"
                    : `Diunggah oleh ${partnerDisplayName || "Pasangan"}`}
                </p>
              </div>

              {!viewingItem.is_hidden && viewingItem.file_type !== "video" ? (
                <button
                  onClick={() => handleToggleHighlight(viewingItem)}
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                  title="Favorit"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      viewingItem.is_highlight
                        ? "text-accent fill-accent"
                        : "text-white/70"
                    }`}
                  />
                </button>
              ) : (
                <div className="w-9" />
              )}
            </div>

            {/* Media Content */}
            <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
              {viewingItem.file_type === "video" ? (
                <video src={viewingUrl} controls autoPlay className="max-h-[75vh] w-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={viewingUrl || getPublicMediaUrl(viewingItem.file_path)}
                  alt={viewingItem.caption || "Foto"}
                  className="max-h-[75vh] max-w-full object-contain"
                />
              )}
            </div>

            {/* Bottom Bar */}
            <div className="p-4 pb-safe space-y-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
              {viewingItem.caption && (
                <p className="text-center text-xs text-white/90 px-4 max-w-md mx-auto italic">
                  &ldquo;{viewingItem.caption}&rdquo;
                </p>
              )}

              <div className="flex items-center justify-center gap-6 pt-1">
                <button
                  onClick={() => handleDeleteItem(viewingItem)}
                  className="p-2 text-white/60 hover:text-red-400 transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
