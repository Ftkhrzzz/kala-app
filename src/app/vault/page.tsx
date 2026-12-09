"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import {
  getVaultFolders,
  createVaultFolder,
  renameVaultFolder,
  deleteVaultFolder,
  getVaultItems,
  uploadVaultFile,
  getVaultMediaUrl,
  getPublicMediaUrl,
  deleteVaultItem,
  deleteMultipleVaultItems,
  toggleHighlightVaultItem,
  moveVaultItemToFolder,
  moveMultipleVaultItemsToFolder,
  getHiddenVaultSignedUrls,
  setHiddenVaultPassword,
  verifyHiddenVaultPassword,
  validateStrongHiddenPassword,
  requestChangeHiddenVaultPassword,
  cancelChangeHiddenVaultPassword,
  approveChangeHiddenVaultPassword,
  requestDeleteHiddenVaultItems,
  cancelDeleteHiddenVaultItems,
  confirmDeleteHiddenVaultItems,
  migrateHiddenVaultToR2,
} from "@/services/vault";
import { getOptimizedMediaUrl, getVideoThumbnailUrl } from "@/lib/cloudinary";
import {
  getCached,
  setCached,
  hasCached,
  vaultCacheKey,
  highlightsCacheKey,
  hiddenItemsCacheKey,
  HIDDEN_SIGNED_URLS_CACHE_KEY,
  CachedSignedUrlEntry,
  VaultCacheData,
} from "@/lib/appCache";
import {
  downloadSingleOriginalMedia,
  downloadMultipleOriginalMediaAsZip,
} from "@/lib/mediaDownload";
import { notifyPartnerPush } from "@/services/push";
import { playSound } from "@/lib/sound";
import { VaultFolder, VaultItem } from "@/types/database";
import { formatDateIndo } from "@/lib/utils";
import {
  Lock,
  Plus,
  Folder,
  Trash2,
  Video,
  Image as ImageIcon,
  Heart,
  ChevronLeft,
  ChevronRight,
  X,
  UploadCloud,
  FolderPlus,
  Users,
  Pencil,
  FolderInput,
  Check,
  Download,
  CheckSquare,
  Unlock,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  Play,
  Clock,
} from "lucide-react";

type VaultTab = "all" | "favorites" | "videos" | "albums" | "hidden";

export default function VaultPage() {
  const { couple, profile, partnerDisplayName, refreshUserData } = useAuth();
  const [activeTab, setActiveTab] = useState<VaultTab>("all");

  // Hidden Vault unlock, setup, change password & signed URL state
  const [isHiddenUnlocked, setIsHiddenUnlocked] = useState(false);
  const [hiddenSignedUrls, setHiddenSignedUrls] = useState<Record<string, string>>({});
  const [hiddenPasswordInput, setHiddenPasswordInput] = useState("");
  const [showHiddenPassword, setShowHiddenPassword] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const [setupPassword, setSetupPassword] = useState("");
  const [setupConfirmPassword, setSetupConfirmPassword] = useState("");
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [isSettingHiddenPassword, setIsSettingHiddenPassword] = useState(false);

  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [changeNewPassword, setChangeNewPassword] = useState("");
  const [changeConfirmPassword, setChangeConfirmPassword] = useState("");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [failedUnlockAttempts, setFailedUnlockAttempts] = useState(0);
  const [unlockCooldownUntil, setUnlockCooldownUntil] = useState(0);
  const [cooldownSecondsLeft, setCooldownSecondsLeft] = useState(0);

  // Data
  const initialVault = couple?.id ? getCached<VaultCacheData>(vaultCacheKey(couple.id)) : undefined;
  const [folders, setFolders] = useState<VaultFolder[]>(initialVault?.folders ?? []);
  const [selectedFolder, setSelectedFolder] = useState<VaultFolder | null>(null);
  const [publicItems, setPublicItems] = useState<VaultItem[]>(initialVault?.publicItems ?? []);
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

  // Rename folder modal
  const [renamingFolder, setRenamingFolder] = useState<VaultFolder | null>(null);
  const [renameFolderInput, setRenameFolderInput] = useState("");
  const [isRenamingFolder, setIsRenamingFolder] = useState(false);

  // Move single item to album modal
  const [movingItem, setMovingItem] = useState<VaultItem | null>(null);
  const [isMovingItem, setIsMovingItem] = useState(false);

  // Pick existing photos into album modal
  const [pickPhotosModalOpen, setPickPhotosModalOpen] = useState(false);
  const [selectedPickIds, setSelectedPickIds] = useState<string[]>([]);
  const [isMovingBatch, setIsMovingBatch] = useState(false);

  // iOS-style Fullscreen Viewer
  const [viewingItem, setViewingItem] = useState<VaultItem | null>(null);
  const [viewingUrl, setViewingUrl] = useState<string>("");
  const [isDownloadingSingle, setIsDownloadingSingle] = useState(false);
  const [isViewerUiHidden, setIsViewerUiHidden] = useState(false);
  const [isViewerZoomed, setIsViewerZoomed] = useState(false);
  const viewerTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const viewerSwipedRef = useRef(false);
  const viewerLastTapRef = useRef<number>(0);
  const viewerTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hiddenAutoLockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Multi-select mode (Pilih banyak untuk Download / Pindah Album / Hapus)
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isBatchDownloading, setIsBatchDownloading] = useState(false);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);
  const [isProcessingHiddenDelete, setIsProcessingHiddenDelete] = useState(false);
  const [isProcessingPasswordApproval, setIsProcessingPasswordApproval] = useState(false);
  const [isMigratingR2, setIsMigratingR2] = useState(false);
  const [batchMoveModalOpen, setBatchMoveModalOpen] = useState(false);
  const [isBatchMoving, setIsBatchMoving] = useState(false);

  const toast = useToast();

  const loadHiddenItemsWithUrls = useCallback(async (coupleId: string) => {
    // Hidrasi instan dari cache memori (re-use presigned URL agar browser cache langsung hit)
    const cachedHidden = getCached<VaultItem[]>(hiddenItemsCacheKey(coupleId));
    if (cachedHidden && cachedHidden.length > 0) {
      setHiddenItems(cachedHidden);
      const cachedUrlMap =
        getCached<Record<string, CachedSignedUrlEntry>>(HIDDEN_SIGNED_URLS_CACHE_KEY) || {};
      const now = Date.now();
      const instantUrls: Record<string, string> = {};
      for (const item of cachedHidden) {
        const entry = cachedUrlMap[item.file_path];
        if (entry && entry.expiresAt > now) {
          instantUrls[item.file_path] = entry.url;
        }
      }
      if (Object.keys(instantUrls).length > 0) {
        setHiddenSignedUrls((prev) => ({ ...prev, ...instantUrls }));
      }
    }

    const allHidden = await getVaultItems(coupleId, null, true);
    setHiddenItems(allHidden);
    setCached(hiddenItemsCacheKey(coupleId), allHidden);
    const urls = await getHiddenVaultSignedUrls(allHidden.map((i) => i.file_path));
    setHiddenSignedUrls(urls);
  }, []);

  const loadData = useCallback(async () => {
    if (!couple?.id) return;
    const key = vaultCacheKey(couple.id);
    if (!hasCached(key)) {
      setIsLoading(true);
    }
    try {
      const [allFolders, allPublic] = await Promise.all([
        getVaultFolders(couple.id),
        getVaultItems(couple.id, null, false),
      ]);
      setFolders(allFolders);
      setPublicItems(allPublic);
      setCached<VaultCacheData>(key, { folders: allFolders, publicItems: allPublic });
      setCached(highlightsCacheKey(couple.id), allPublic.filter((i) => i.is_highlight));

      if (isHiddenUnlocked) {
        await loadHiddenItemsWithUrls(couple.id);
      }
    } catch (err) {
      console.error("Error loading vault data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [couple?.id, isHiddenUnlocked, loadHiddenItemsWithUrls]);

  useEffect(() => {
    loadData();
    window.addEventListener("kala_vault_updated", loadData);
    return () => window.removeEventListener("kala_vault_updated", loadData);
  }, [loadData]);

  const lockHiddenVault = useCallback(() => {
    setIsHiddenUnlocked(false);
    setHiddenItems([]);
    setHiddenSignedUrls({});
    setHiddenPasswordInput("");
    setViewingItem((prev) => (prev?.is_hidden ? null : prev));
    setIsSelectMode(false);
    setSelectedItemIds([]);
  }, []);

  // Auto-lock Hidden Vault setelah 60 detik di background (kecuali sedang lihat media / upload)
  useEffect(() => {
    const clearAutoLockTimer = () => {
      if (hiddenAutoLockTimerRef.current) {
        clearTimeout(hiddenAutoLockTimerRef.current);
        hiddenAutoLockTimerRef.current = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        clearAutoLockTimer();
        return;
      }
      if (document.visibilityState === "hidden" && isHiddenUnlocked) {
        if (uploadModalOpen || Boolean(viewingItem)) return;
        clearAutoLockTimer();
        hiddenAutoLockTimerRef.current = setTimeout(() => {
          lockHiddenVault();
        }, 60000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearAutoLockTimer();
    };
  }, [isHiddenUnlocked, uploadModalOpen, viewingItem, lockHiddenVault]);

  // Countdown cooldown jika salah password berulang kali
  useEffect(() => {
    if (unlockCooldownUntil <= Date.now()) {
      setCooldownSecondsLeft(0);
      return;
    }

    const updateCountdown = () => {
      const remaining = Math.ceil((unlockCooldownUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setCooldownSecondsLeft(0);
        setUnlockCooldownUntil(0);
        setFailedUnlockAttempts(0);
      } else {
        setCooldownSecondsLeft(remaining);
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [unlockCooldownUntil]);

  // Tab switch (auto-lock ketika keluar dari tab hidden)
  const handleTabSwitch = (tab: VaultTab) => {
    if (activeTab === "hidden" && tab !== "hidden" && isHiddenUnlocked) {
      lockHiddenVault();
    }
    setActiveTab(tab);
    setSelectedFolder(null);
    if (tab === "hidden" && !isHiddenUnlocked) {
      setHiddenPasswordInput("");
    }
  };

  // Setup sandi kuat Hidden Vault pertama kali (dipakai berdua)
  const handleSetupHiddenPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple?.id) return;

    const strength = validateStrongHiddenPassword(setupPassword);
    if (!strength.isValid) {
      toast.error("Sandi harus minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.");
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      toast.error("Konfirmasi sandi tidak cocok.");
      return;
    }

    setIsSettingHiddenPassword(true);
    try {
      await setHiddenVaultPassword(couple.id, setupPassword);
      await refreshUserData();
      setIsHiddenUnlocked(true);
      setSetupPassword("");
      setSetupConfirmPassword("");
      await loadHiddenItemsWithUrls(couple.id);
      toast.success("Sandi Hidden Vault berdua berhasil dibuat & dibuka!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan sandi Hidden Vault");
    } finally {
      setIsSettingHiddenPassword(false);
    }
  };

  // Unlock hidden vault dengan sandi kuat bersama
  const handleUnlockHidden = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple?.hidden_vault_password_hash) return;
    if (cooldownSecondsLeft > 0) {
      toast.error(`Terlalu banyak percobaan. Tunggu ${cooldownSecondsLeft} detik.`);
      return;
    }

    setIsUnlocking(true);
    try {
      const isValid = await verifyHiddenVaultPassword(
        hiddenPasswordInput,
        couple.hidden_vault_password_hash
      );
      if (isValid) {
        setIsHiddenUnlocked(true);
        setHiddenPasswordInput("");
        setFailedUnlockAttempts(0);
        setUnlockCooldownUntil(0);
        if (couple?.id) {
          await loadHiddenItemsWithUrls(couple.id);
        }
      } else {
        const nextAttempts = failedUnlockAttempts + 1;
        setFailedUnlockAttempts(nextAttempts);
        if (nextAttempts >= 5) {
          setUnlockCooldownUntil(Date.now() + 30000);
          toast.error("Salah 5 kali. Coba lagi dalam 30 detik.");
        } else {
          toast.error(`Sandi salah. Sisa percobaan sebelum jeda: ${5 - nextAttempts}x.`);
        }
      }
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleLockHidden = () => {
    lockHiddenVault();
    setActiveTab("all");
  };

  // Ubah sandi Hidden Vault (Ajukan ke pasangan -> aktif setelah disetujui berdua)
  const handleChangeHiddenPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple?.id || !couple.hidden_vault_password_hash || !profile?.id) return;

    if (couple.pending_hidden_password_hash && couple.hidden_password_change_requested_by) {
      toast.error("Masih ada pengajuan ganti sandi yang menunggu persetujuan.");
      return;
    }

    const currentValid = await verifyHiddenVaultPassword(
      currentPasswordInput,
      couple.hidden_vault_password_hash
    );
    if (!currentValid) {
      toast.error("Sandi saat ini salah.");
      return;
    }

    const strength = validateStrongHiddenPassword(changeNewPassword);
    if (!strength.isValid) {
      toast.error("Sandi baru harus minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.");
      return;
    }
    if (changeNewPassword !== changeConfirmPassword) {
      toast.error("Konfirmasi sandi baru tidak cocok.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await requestChangeHiddenVaultPassword(couple.id, changeNewPassword, profile.id);
      await refreshUserData();
      notifyPartnerPush({
        title: "Hidden Vault",
        body: "{sender} mengajukan ganti sandi",
        url: "/vault",
        tag: "kala-hidden-pw",
      });
      setChangePasswordModalOpen(false);
      setCurrentPasswordInput("");
      setChangeNewPassword("");
      setChangeConfirmPassword("");
      toast.success(`Pengajuan ganti sandi dikirim ke ${partnerDisplayName || "pasangan"}.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengajukan ganti sandi");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleApprovePasswordChange = async () => {
    if (!couple?.id || !couple.pending_hidden_password_hash) return;
    if (
      !confirm(
        `Setujui pergantian sandi Hidden Vault? Pastikan kamu sudah tahu sandi barunya dari ${
          partnerDisplayName || "pasanganmu"
        }.`
      )
    ) {
      return;
    }

    setIsProcessingPasswordApproval(true);
    try {
      await approveChangeHiddenVaultPassword(couple.id, couple.pending_hidden_password_hash);
      await refreshUserData();
      playSound("success");
      toast.success("Sandi Hidden Vault berhasil diganti.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menyetujui ganti sandi");
    } finally {
      setIsProcessingPasswordApproval(false);
    }
  };

  const handleCancelPasswordChange = async () => {
    if (!couple?.id) return;
    setIsProcessingPasswordApproval(true);
    try {
      await cancelChangeHiddenVaultPassword(couple.id);
      await refreshUserData();
      toast.success("Pengajuan ganti sandi dibatalkan.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal membatalkan pengajuan");
    } finally {
      setIsProcessingPasswordApproval(false);
    }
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
  const openViewer = useCallback(
    async (item: VaultItem) => {
      setIsViewerZoomed(false);
      setViewingItem(item);
      if (item.is_hidden && hiddenSignedUrls[item.file_path]) {
        setViewingUrl(hiddenSignedUrls[item.file_path]);
        return;
      }
      setViewingUrl("");
      const url = item.is_hidden
        ? await getVaultMediaUrl(item.file_path, true)
        : await getVaultMediaUrl(item.file_path, false);
      setViewingUrl(url);
    },
    [hiddenSignedUrls]
  );

  const closeViewer = useCallback(() => {
    if (viewerTapTimerRef.current) {
      clearTimeout(viewerTapTimerRef.current);
      viewerTapTimerRef.current = null;
    }
    setViewingItem(null);
    setIsViewerUiHidden(false);
    setIsViewerZoomed(false);
  }, []);

  const handleViewerPhotoTap = useCallback(() => {
    if (viewerSwipedRef.current) {
      viewerSwipedRef.current = false;
      return;
    }
    const now = Date.now();
    if (now - viewerLastTapRef.current < 280) {
      if (viewerTapTimerRef.current) {
        clearTimeout(viewerTapTimerRef.current);
        viewerTapTimerRef.current = null;
      }
      viewerLastTapRef.current = 0;
      setIsViewerZoomed((prev) => !prev);
    } else {
      viewerLastTapRef.current = now;
      if (viewerTapTimerRef.current) {
        clearTimeout(viewerTapTimerRef.current);
      }
      viewerTapTimerRef.current = setTimeout(() => {
        setIsViewerUiHidden((prev) => !prev);
        viewerTapTimerRef.current = null;
      }, 280);
    }
  }, []);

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
    } catch {
      toast.error("Gagal mengubah sorotan");
    }
  };

  // Keep open viewer synced when hiddenItems refresh via realtime
  useEffect(() => {
    setViewingItem((prev) => {
      if (!prev || !prev.is_hidden) return prev;
      const latest = hiddenItems.find((i) => i.id === prev.id);
      return latest || null;
    });
  }, [hiddenItems]);

  // Delete item (Hidden Vault requires mutual approval from both partners)
  const handleApproveHiddenDelete = async (items: VaultItem[]) => {
    if (items.length === 0) return;
    const msg =
      items.length === 1
        ? "Setujui penghapusan permanen item ini di Hidden Vault? File tidak bisa dikembalikan."
        : `Setujui penghapusan permanen ${items.length} item di Hidden Vault? File tidak bisa dikembalikan.`;
    if (!confirm(msg)) return;

    setIsProcessingHiddenDelete(true);
    try {
      await confirmDeleteHiddenVaultItems(items);
      playSound("success");
      const deletedIds = new Set(items.map((i) => i.id));
      if (viewingItem && deletedIds.has(viewingItem.id)) {
        setViewingItem(null);
      }
      setIsSelectMode(false);
      setSelectedItemIds([]);
      toast.success(
        items.length === 1
          ? "Item Hidden Vault dihapus."
          : `${items.length} item Hidden Vault dihapus.`
      );
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus item Hidden Vault");
    } finally {
      setIsProcessingHiddenDelete(false);
    }
  };

  const handleCancelHiddenDelete = async (itemIds: string[]) => {
    if (itemIds.length === 0) return;
    setIsProcessingHiddenDelete(true);
    try {
      await cancelDeleteHiddenVaultItems(itemIds);
      const idSet = new Set(itemIds);
      if (viewingItem && idSet.has(viewingItem.id)) {
        setViewingItem({
          ...viewingItem,
          delete_requested_by: null,
          delete_requested_at: null,
        });
      }
      toast.success("Pengajuan hapus dibatalkan.");
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal membatalkan pengajuan");
    } finally {
      setIsProcessingHiddenDelete(false);
    }
  };

  const handleDeleteItem = async (item: VaultItem) => {
    if (item.is_hidden) {
      if (!profile?.id) return;

      if (!item.delete_requested_by) {
        if (
          !confirm(
            `Ajukan penghapusan item ini? Item baru terhapus permanen setelah disetujui oleh ${
              partnerDisplayName || "pasanganmu"
            }.`
          )
        ) {
          return;
        }
        setIsProcessingHiddenDelete(true);
        try {
          await requestDeleteHiddenVaultItems([item.id], profile.id);
          notifyPartnerPush({
            title: "Hidden Vault",
            body: "{sender} mengajukan hapus 1 item",
            url: "/vault",
            tag: "kala-hidden-delete",
          });
          if (viewingItem && viewingItem.id === item.id) {
            setViewingItem({
              ...viewingItem,
              delete_requested_by: profile.id,
              delete_requested_at: new Date().toISOString(),
            });
          }
          toast.success(`Pengajuan hapus dikirim ke ${partnerDisplayName || "pasangan"}.`);
          await loadData();
        } catch (err: unknown) {
          toast.error(err instanceof Error ? err.message : "Gagal mengajukan penghapusan");
        } finally {
          setIsProcessingHiddenDelete(false);
        }
        return;
      }

      if (item.delete_requested_by !== profile.id) {
        await handleApproveHiddenDelete([item]);
      }
      return;
    }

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

  // Rename album
  const openRenameModal = (folder: VaultFolder, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRenamingFolder(folder);
    setRenameFolderInput(folder.name);
  };

  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingFolder || !renameFolderInput.trim()) return;
    setIsRenamingFolder(true);
    try {
      const updated = await renameVaultFolder(renamingFolder.id, renameFolderInput);
      if (selectedFolder?.id === updated.id) {
        setSelectedFolder(updated);
      }
      setRenamingFolder(null);
      setRenameFolderInput("");
      toast.success("Nama album diperbarui!");
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah nama album");
    } finally {
      setIsRenamingFolder(false);
    }
  };

  // Delete album (keep items in Semua)
  const handleDeleteFolder = async (folder: VaultFolder, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm(`Hapus album "${folder.name}"? Foto & video di dalamnya tetap aman di tab Semua.`)) {
      return;
    }
    try {
      await deleteVaultFolder(folder.id);
      if (selectedFolder?.id === folder.id) {
        setSelectedFolder(null);
      }
      toast.success("Album dihapus.");
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus album");
    }
  };

  // Move single item to album
  const handleMoveItemToFolder = async (folderId: string | null) => {
    if (!movingItem) return;
    setIsMovingItem(true);
    try {
      await moveVaultItemToFolder(movingItem.id, folderId);
      setPublicItems((prev) =>
        prev.map((it) => (it.id === movingItem.id ? { ...it, folder_id: folderId } : it))
      );
      if (viewingItem && viewingItem.id === movingItem.id) {
        setViewingItem({ ...viewingItem, folder_id: folderId });
      }
      setMovingItem(null);
      const targetName = publicFolders.find((f) => f.id === folderId)?.name;
      toast.success(targetName ? `Dipindahkan ke album "${targetName}"` : "Dikeluarkan dari album");
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memindahkan ke album");
    } finally {
      setIsMovingItem(false);
    }
  };

  // Pick existing photos into current album
  const togglePickPhoto = (id: string) => {
    setSelectedPickIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmPickPhotos = async () => {
    if (!selectedFolder || selectedPickIds.length === 0) return;
    setIsMovingBatch(true);
    try {
      await moveMultipleVaultItemsToFolder(selectedPickIds, selectedFolder.id);
      toast.success(`${selectedPickIds.length} item dipindahkan ke album!`);
      setPickPhotosModalOpen(false);
      setSelectedPickIds([]);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memindahkan foto");
    } finally {
      setIsMovingBatch(false);
    }
  };

  // Single Download (100% file asli)
  const handleDownloadSingle = async (item: VaultItem) => {
    setIsDownloadingSingle(true);
    try {
      const originalUrl = item.is_hidden
        ? hiddenSignedUrls[item.file_path] ||
          (viewingItem?.id === item.id ? viewingUrl : "") ||
          (await getVaultMediaUrl(item.file_path, true))
        : getPublicMediaUrl(item.file_path);
      if (!originalUrl) throw new Error("URL media tidak tersedia");
      const dateTag = item.created_at.slice(0, 10);
      await downloadSingleOriginalMedia(
        originalUrl,
        `kala-${dateTag}-${item.id.slice(0, 6)}`,
        item.file_type === "video"
      );
      toast.success("Mengunduh file kualitas asli...");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunduh file");
    } finally {
      setIsDownloadingSingle(false);
    }
  };

  // Multi-select mode handlers
  useEffect(() => {
    setIsSelectMode(false);
    setSelectedItemIds([]);
  }, [activeTab, selectedFolder]);

  const toggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBatchDownload = async () => {
    const selected = currentDisplayedItems.filter((i) => selectedItemIds.includes(i.id));
    if (selected.length === 0) return;

    setIsBatchDownloading(true);
    try {
      if (selected.length === 1) {
        await handleDownloadSingle(selected[0]);
      } else {
        const resolved = await Promise.all(
          selected.map(async (item, idx) => {
            const url = item.is_hidden
              ? hiddenSignedUrls[item.file_path] || (await getVaultMediaUrl(item.file_path, true))
              : getPublicMediaUrl(item.file_path);
            return {
              url,
              filenameBase: `kala-${item.created_at.slice(0, 10)}-${idx + 1}`,
              isVideo: item.file_type === "video",
            };
          })
        );
        const valid = resolved.filter((r) => Boolean(r.url));
        await downloadMultipleOriginalMediaAsZip(
          valid,
          `kala-kenangan-${new Date().toISOString().slice(0, 10)}.zip`
        );
        toast.success(`${valid.length} file asli berhasil diunduh (.zip)!`);
      }
      setIsSelectMode(false);
      setSelectedItemIds([]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunduh file pilihan");
    } finally {
      setIsBatchDownloading(false);
    }
  };

  const handleBatchDelete = async () => {
    const selected = currentDisplayedItems.filter((i) => selectedItemIds.includes(i.id));
    if (selected.length === 0) return;

    if (activeTab === "hidden") {
      if (!profile?.id) return;
      const fromPartner = selected.filter(
        (i) => i.delete_requested_by && i.delete_requested_by !== profile.id
      );
      const notRequested = selected.filter((i) => !i.delete_requested_by);

      if (fromPartner.length > 0 && notRequested.length === 0) {
        await handleApproveHiddenDelete(fromPartner);
        return;
      }

      if (notRequested.length === 0) {
        toast.info(
          `Item terpilih sedang menunggu persetujuan ${partnerDisplayName || "pasangan"}.`
        );
        return;
      }

      if (
        !confirm(
          `Ajukan hapus ${notRequested.length} item Hidden Vault? Item baru terhapus permanen setelah disetujui ${
            partnerDisplayName || "pasanganmu"
          }.`
        )
      ) {
        return;
      }

      setIsBatchDeleting(true);
      try {
        await requestDeleteHiddenVaultItems(
          notRequested.map((i) => i.id),
          profile.id
        );
        if (fromPartner.length > 0) {
          await confirmDeleteHiddenVaultItems(fromPartner);
          playSound("success");
        }
        notifyPartnerPush({
          title: "Hidden Vault",
          body: `{sender} mengajukan hapus ${notRequested.length} item`,
          url: "/vault",
          tag: "kala-hidden-delete",
        });
        toast.success(
          `Pengajuan hapus ${notRequested.length} item dikirim ke ${
            partnerDisplayName || "pasangan"
          }.`
        );
        setIsSelectMode(false);
        setSelectedItemIds([]);
        await loadData();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Gagal memproses penghapusan");
      } finally {
        setIsBatchDeleting(false);
      }
      return;
    }

    if (!confirm(`Hapus ${selected.length} item terpilih secara permanen dari Kenangan?`)) {
      return;
    }

    setIsBatchDeleting(true);
    try {
      await deleteMultipleVaultItems(selected);
      toast.success(`${selected.length} item dihapus.`);
      setIsSelectMode(false);
      setSelectedItemIds([]);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus item pilihan");
    } finally {
      setIsBatchDeleting(false);
    }
  };

  const handleBatchMoveToFolder = async (folderId: string | null) => {
    if (selectedItemIds.length === 0) return;
    setIsBatchMoving(true);
    try {
      await moveMultipleVaultItemsToFolder(selectedItemIds, folderId);
      const targetName = publicFolders.find((f) => f.id === folderId)?.name;
      toast.success(
        targetName
          ? `${selectedItemIds.length} item dipindahkan ke album "${targetName}"`
          : `${selectedItemIds.length} item dikeluarkan dari album`
      );
      setBatchMoveModalOpen(false);
      setIsSelectMode(false);
      setSelectedItemIds([]);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memindahkan ke album");
    } finally {
      setIsBatchMoving(false);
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
  const canUseSelectMode =
    currentDisplayedItems.length > 0 &&
    !(activeTab === "albums" && !selectedFolder) &&
    !(activeTab === "hidden" && !isHiddenUnlocked);
  const isAllSelected =
    currentDisplayedItems.length > 0 &&
    selectedItemIds.length === currentDisplayedItems.length;

  const viewingIndex = viewingItem
    ? currentDisplayedItems.findIndex((i) => i.id === viewingItem.id)
    : -1;
  const hasPrevViewerItem = viewingIndex > 0;
  const hasNextViewerItem =
    viewingIndex >= 0 && viewingIndex < currentDisplayedItems.length - 1;

  const navigateViewer = useCallback(
    (direction: "prev" | "next") => {
      if (viewingIndex < 0) return;
      const nextIdx = direction === "prev" ? viewingIndex - 1 : viewingIndex + 1;
      const nextItem = currentDisplayedItems[nextIdx];
      if (nextItem) {
        void openViewer(nextItem);
      }
    },
    [viewingIndex, currentDisplayedItems, openViewer]
  );

  useEffect(() => {
    if (!viewingItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        navigateViewer("prev");
      } else if (e.key === "ArrowRight") {
        navigateViewer("next");
      } else if (e.key === "Escape") {
        closeViewer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewingItem, navigateViewer, closeViewer]);

  const partnerHiddenDeleteRequests = hiddenItems.filter(
    (i) => Boolean(i.delete_requested_by) && i.delete_requested_by !== profile?.id
  );
  const myHiddenDeleteRequests = hiddenItems.filter(
    (i) => i.delete_requested_by === profile?.id
  );
  const selectedHiddenItems =
    activeTab === "hidden"
      ? hiddenItems.filter((i) => selectedItemIds.includes(i.id))
      : [];
  const allSelectedArePartnerRequests =
    selectedHiddenItems.length > 0 &&
    selectedHiddenItems.every(
      (i) => Boolean(i.delete_requested_by) && i.delete_requested_by !== profile?.id
    );

  const legacySupabaseHiddenCount = hiddenItems.filter(
    (i) => i.is_hidden && !i.file_path.startsWith("r2:") && !i.file_path.startsWith("http")
  ).length;

  const handleMigrateToR2 = async () => {
    if (!couple?.id) return;
    setIsMigratingR2(true);
    try {
      const res = await migrateHiddenVaultToR2(couple.id);
      await loadHiddenItemsWithUrls(couple.id);
      if (res.failed > 0) {
        toast.error(`${res.migrated} dipindah, ${res.failed} gagal dipindah ke R2.`);
      } else {
        toast.success(`${res.migrated} file berhasil dipindahkan ke Cloudflare R2.`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memindahkan file ke R2");
    } finally {
      setIsMigratingR2(false);
    }
  };

  const hasPendingPasswordChange = Boolean(
    couple?.pending_hidden_password_hash && couple?.hidden_password_change_requested_by
  );
  const isPasswordChangeByPartner =
    hasPendingPasswordChange && couple?.hidden_password_change_requested_by !== profile?.id;
  const isPasswordChangeByMe =
    hasPendingPasswordChange && couple?.hidden_password_change_requested_by === profile?.id;

  const setupStrength = validateStrongHiddenPassword(setupPassword);
  const changeStrength = validateStrongHiddenPassword(changeNewPassword);

  const renderStrengthChecklist = (check: ReturnType<typeof validateStrongHiddenPassword>) => {
    const rules = [
      { ok: check.minLength, label: "Min. 8 karakter" },
      { ok: check.hasUpper, label: "Huruf besar (A-Z)" },
      { ok: check.hasLower, label: "Huruf kecil (a-z)" },
      { ok: check.hasNumber, label: "Angka (0-9)" },
      { ok: check.hasSymbol, label: "Simbol (!@#$...)" },
    ];
    return (
      <div className="grid grid-cols-2 gap-1.5 text-left pt-1">
        {rules.map((r) => (
          <div
            key={r.label}
            className={`flex items-center gap-1.5 text-[11px] ${
              r.ok ? "text-status-success font-medium" : "text-appText-light"
            }`}
          >
            <Check className={`h-3 w-3 shrink-0 ${r.ok ? "opacity-100" : "opacity-30"}`} />
            <span>{r.label}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderVideoTile = (sourceUrl?: string | null, caption?: string | null) => {
    const posterUrl = sourceUrl ? getVideoThumbnailUrl(sourceUrl) : null;
    return (
      <div className="relative w-full h-full bg-neutral-900">
        {posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt={caption || "Video"}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : sourceUrl ? (
          <video
            src={`${sourceUrl}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            className="w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/70">
            <Video className="h-6 w-6" />
          </div>
        )}
        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 bg-black/65 backdrop-blur-xs px-1.5 py-0.5 rounded text-[9px] text-white font-semibold">
          <Play className="h-2.5 w-2.5 fill-white" />
          <span>VID</span>
        </span>
      </div>
    );
  };

  return (
      <div className="max-w-2xl mx-auto space-y-3 pb-8">
        {/* iOS-Style Top Bar */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {selectedFolder ? (
            <button
              onClick={() => setSelectedFolder(null)}
              className="flex items-center gap-1 text-primary text-sm font-medium active:opacity-70 transition-opacity cursor-pointer -ml-1 shrink-0"
            >
              <ChevronLeft className="h-5 w-5" />
              <span>Album</span>
            </button>
          ) : (
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-appText truncate">
              Kenangan
            </h1>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {activeTab === "hidden" && isHiddenUnlocked && !isSelectMode && (
              <>
                <button
                  type="button"
                  onClick={() => setChangePasswordModalOpen(true)}
                  className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-full bg-surface-muted text-appText-light hover:text-appText flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer"
                  title="Ubah Sandi Hidden Vault"
                  aria-label="Ubah Sandi Hidden Vault"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ubah Sandi</span>
                </button>
                <button
                  type="button"
                  onClick={handleLockHidden}
                  className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-full bg-surface-muted text-appText-light hover:text-appText flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer"
                  title="Kunci Hidden Vault"
                  aria-label="Kunci Hidden Vault"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Kunci</span>
                </button>
              </>
            )}

            {canUseSelectMode && !isSelectMode && (
              <button
                type="button"
                onClick={() => {
                  setIsSelectMode(true);
                  setSelectedItemIds([]);
                }}
                className="px-2.5 sm:px-3 py-1 rounded-full bg-surface-muted hover:bg-border/60 text-xs font-semibold text-appText transition-colors cursor-pointer flex items-center gap-1"
              >
                <CheckSquare className="h-3.5 w-3.5 text-primary" />
                <span>Pilih</span>
              </button>
            )}

            {isSelectMode && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedItemIds(
                      isAllSelected ? [] : currentDisplayedItems.map((i) => i.id)
                    )
                  }
                  className="px-2.5 py-1 rounded-full bg-surface-muted hover:bg-border/60 text-xs font-semibold text-primary transition-colors cursor-pointer"
                >
                  {isAllSelected ? "Kosongkan" : "Pilih Semua"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSelectMode(false);
                    setSelectedItemIds([]);
                  }}
                  className="px-3 py-1 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
                >
                  Selesai
                </button>
              </>
            )}

            {!isSelectMode && !(activeTab === "hidden" && !isHiddenUnlocked) && (
              <button
                onClick={() => {
                  if (activeTab === "albums" && !selectedFolder) {
                    setNewFolderModalOpen(true);
                  } else {
                    if (selectedFolder) setTargetFolderId(selectedFolder.id);
                    setUploadModalOpen(true);
                  }
                }}
                title={activeTab === "albums" && !selectedFolder ? "Buat Album Baru" : "Tambah Foto"}
                className="h-8 w-8 rounded-full bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-2xs"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Batch Action Bar (Mode Pilih) */}
        {isSelectMode && (
          <div
            className="sticky top-0 z-20 p-2.5 rounded-2xl border border-primary/30 shadow-md flex flex-wrap items-center justify-between gap-2"
            style={{ backgroundColor: "var(--color-surface-solid, #FFFFFF)" }}
          >
            <span className="text-xs font-semibold text-appText pl-1">
              {selectedItemIds.length} dipilih
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={selectedItemIds.length === 0 || isBatchDownloading || isBatchDeleting}
                isLoading={isBatchDownloading}
                onClick={handleBatchDownload}
                className="text-xs h-8 px-2.5 gap-1 rounded-xl"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </Button>
              {activeTab !== "hidden" && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={selectedItemIds.length === 0 || isBatchDownloading || isBatchDeleting}
                  onClick={() => setBatchMoveModalOpen(true)}
                  className="text-xs h-8 px-2.5 gap-1 rounded-xl"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  <span>Album</span>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="danger"
                disabled={
                  selectedItemIds.length === 0 ||
                  isBatchDownloading ||
                  isBatchDeleting ||
                  isProcessingHiddenDelete
                }
                isLoading={isBatchDeleting || isProcessingHiddenDelete}
                onClick={handleBatchDelete}
                className="text-xs h-8 px-2.5 gap-1 rounded-xl"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {activeTab === "hidden" && allSelectedArePartnerRequests
                    ? "Setujui Hapus"
                    : "Hapus"}
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* Selected Album Title (if drilled down) */}
        {selectedFolder && (
          <div className="space-y-2.5 pb-1">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-appText leading-tight break-words">
                {selectedFolder.name}
              </h2>
              <p className="text-xs text-appText-light flex items-center gap-1.5 mt-0.5">
                <Users className="h-3 w-3 text-primary shrink-0" />
                <span>{currentDisplayedItems.length} item</span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedPickIds([]);
                  setPickPhotosModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-muted hover:bg-border/60 text-appText text-xs font-medium transition-colors cursor-pointer"
                title="Pilih foto dari galeri untuk dimasukkan ke album"
              >
                <FolderInput className="h-3.5 w-3.5 text-primary" />
                <span>Masukkan Foto</span>
              </button>
              <button
                type="button"
                onClick={() => openRenameModal(selectedFolder)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-muted hover:bg-border/60 text-appText-light hover:text-appText text-xs font-medium transition-colors cursor-pointer"
                title="Ubah nama album"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Ubah Nama</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteFolder(selectedFolder)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-muted hover:bg-red-500/15 text-appText-light hover:text-status-error text-xs font-medium transition-colors cursor-pointer"
                title="Hapus album"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </button>
            </div>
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
                <div className="text-center py-16 px-4 space-y-4">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                    <FolderPlus className="h-7 w-7" />
                  </div>
                  <p className="text-sm font-semibold text-appText">
                    {selectedFolder
                      ? "Album Masih Kosong"
                      : activeTab === "favorites"
                      ? "Belum Ada Favorit"
                      : activeTab === "videos"
                      ? "Belum Ada Video"
                      : "Belum Ada Foto"}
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
                      <span>Unggah</span>
                    </Button>
                  )}
                </div>
              ) : (
                <div>
                  {/* 3-Column Apple Photos Square Grid */}
                  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
                    {currentDisplayedItems.map((item) => {
                      const isSelected = selectedItemIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() =>
                            isSelectMode ? toggleSelectItem(item.id) : openViewer(item)
                          }
                          className={`group relative aspect-square bg-surface-muted cursor-pointer overflow-hidden select-none active:opacity-85 transition-all ${
                            isSelectMode && isSelected ? "ring-2 ring-primary ring-inset" : ""
                          }`}
                        >
                          {item.file_type === "video" ? (
                            renderVideoTile(getPublicMediaUrl(item.file_path), item.caption)
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getOptimizedMediaUrl(getPublicMediaUrl(item.file_path), "thumb")}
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

                          {/* Multi-Select Checkbox Badge */}
                          {isSelectMode && (
                            <div
                              className={`absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center border transition-colors shadow-xs ${
                                isSelected
                                  ? "bg-primary border-primary text-white"
                                  : "bg-black/40 border-white/80 text-transparent"
                              }`}
                            >
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                      );
                    })}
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
                const coverUrl = coverItem
                  ? coverItem.file_type === "video"
                    ? getVideoThumbnailUrl(getPublicMediaUrl(coverItem.file_path))
                    : getOptimizedMediaUrl(getPublicMediaUrl(coverItem.file_path), "thumb")
                  : null;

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
                    <div className="pt-1.5 px-0.5 flex items-start justify-between gap-1">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-appText truncate">{f.name}</p>
                        <p className="text-[11px] text-appText-light">{folderItems.length} item</p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => openRenameModal(f, e)}
                          className="p-1 rounded-lg text-appText-light hover:text-primary hover:bg-surface-muted transition-colors cursor-pointer"
                          title="Ubah nama album"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteFolder(f, e)}
                          className="p-1 rounded-lg text-appText-light hover:text-status-error hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Hapus album"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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

        {/* TAB 3: TERKUNCI (Hidden Vault Rahasia Berdua - Private Bucket) */}
        {!isLoading && activeTab === "hidden" && (
          <div>
            {!couple?.hidden_vault_password_hash ? (
              <div className="max-w-sm mx-auto py-10 px-4">
                <div className="p-5 rounded-2xl bg-surface border border-border/70 shadow-sm space-y-4 text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-xs">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-appText">Buat Sandi Hidden Vault</h3>

                  <form onSubmit={handleSetupHiddenPassword} className="space-y-3 text-left">
                    <div className="relative">
                      <input
                        type={showSetupPassword ? "text" : "password"}
                        placeholder="Buat sandi kuat"
                        value={setupPassword}
                        onChange={(e) => setSetupPassword(e.target.value)}
                        className="w-full bg-surface-muted/60 border border-border/80 rounded-xl pl-3 pr-10 py-2.5 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
                        autoFocus
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowSetupPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-appText-light hover:text-appText p-1 cursor-pointer"
                        tabIndex={-1}
                      >
                        {showSetupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {renderStrengthChecklist(setupStrength)}

                    <input
                      type={showSetupPassword ? "text" : "password"}
                      placeholder="Ulangi sandi"
                      value={setupConfirmPassword}
                      onChange={(e) => setSetupConfirmPassword(e.target.value)}
                      className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2.5 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
                      required
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isSettingHiddenPassword}
                      disabled={!setupStrength.isValid || !setupConfirmPassword}
                      className="w-full text-xs"
                    >
                      Simpan &amp; Buka
                    </Button>
                  </form>
                </div>
              </div>
            ) : !isHiddenUnlocked ? (
              <div className="max-w-xs mx-auto py-12 px-4 text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-xs">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-appText">Hidden Vault</h3>

                {cooldownSecondsLeft > 0 && (
                  <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-medium text-status-error">
                    Tunggu {cooldownSecondsLeft} detik.
                  </div>
                )}

                <form onSubmit={handleUnlockHidden} className="space-y-3">
                  <div className="relative">
                    <input
                      type={showHiddenPassword ? "text" : "password"}
                      placeholder="Masukkan sandi"
                      value={hiddenPasswordInput}
                      onChange={(e) => setHiddenPasswordInput(e.target.value)}
                      disabled={cooldownSecondsLeft > 0}
                      className="w-full bg-surface-muted/60 border border-border/80 rounded-xl pl-3 pr-10 py-2.5 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary disabled:opacity-50"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowHiddenPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-appText-light hover:text-appText p-1 cursor-pointer"
                      tabIndex={-1}
                    >
                      {showHiddenPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isUnlocking}
                    disabled={!hiddenPasswordInput || cooldownSecondsLeft > 0}
                    className="w-full text-xs"
                  >
                    Buka
                  </Button>
                </form>
              </div>
            ) : (
              <div>
                {/* Banner Persetujuan Ganti Sandi Hidden Vault */}
                {isPasswordChangeByPartner && (
                  <div className="mb-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                    <p className="text-xs font-medium text-appText leading-snug">
                      <span className="font-bold">
                        {partnerDisplayName || "Pasangan"}
                      </span>{" "}
                      mengajukan ganti sandi Hidden Vault. Pastikan kamu sudah tahu sandi barunya
                      sebelum menyetujui.
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isProcessingPasswordApproval}
                        onClick={handleCancelPasswordChange}
                        className="text-xs h-7 px-3 rounded-xl"
                      >
                        Tolak
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        isLoading={isProcessingPasswordApproval}
                        onClick={handleApprovePasswordChange}
                        className="text-xs h-7 px-3 rounded-xl font-semibold"
                      >
                        Setujui Ganti Sandi
                      </Button>
                    </div>
                  </div>
                )}

                {isPasswordChangeByMe && (
                  <div className="mb-3 px-3 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-appText min-w-0">
                      <KeyRound className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>
                        Menunggu persetujuan {partnerDisplayName || "pasangan"} untuk ganti sandi
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={isProcessingPasswordApproval}
                      onClick={handleCancelPasswordChange}
                      className="text-xs font-semibold text-status-error hover:underline shrink-0 cursor-pointer"
                    >
                      Batalkan
                    </button>
                  </div>
                )}

                {legacySupabaseHiddenCount > 0 && (
                  <div className="mb-3 px-3 py-2.5 rounded-2xl bg-primary/10 border border-primary/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-appText font-medium">
                      {legacySupabaseHiddenCount} file lama masih di Supabase
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      isLoading={isMigratingR2}
                      onClick={handleMigrateToR2}
                      className="text-xs h-7 px-3 rounded-xl font-semibold shrink-0"
                    >
                      Pindah ke R2
                    </Button>
                  </div>
                )}

                {hiddenItems.length === 0 ? (
                  <div className="text-center py-16 px-4 space-y-4">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary">
                      <ShieldCheck className="h-7 w-7" />
                    </div>
                    <p className="text-sm font-semibold text-appText">Hidden Vault Kosong</p>
                    <Button size="sm" variant="primary" onClick={() => setUploadModalOpen(true)} className="text-xs gap-1.5 px-4">
                      <Plus className="h-3.5 w-3.5" />
                      <span>Unggah</span>
                    </Button>
                  </div>
                ) : (
                  <div>
                    {/* Banner Persetujuan Hapus dari Pasangan */}
                    {partnerHiddenDeleteRequests.length > 0 && (
                      <div className="mb-3 p-3 rounded-2xl bg-red-500/10 border border-red-500/30 space-y-2">
                        <p className="text-xs font-medium text-appText leading-snug">
                          <span className="font-bold">
                            {partnerDisplayName || "Pasangan"}
                          </span>{" "}
                          mengajukan hapus {partnerHiddenDeleteRequests.length} item di Hidden
                          Vault.
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={isProcessingHiddenDelete}
                            onClick={() =>
                              handleCancelHiddenDelete(
                                partnerHiddenDeleteRequests.map((i) => i.id)
                              )
                            }
                            className="text-xs h-7 px-3 rounded-xl"
                          >
                            Tolak Semua
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            isLoading={isProcessingHiddenDelete}
                            onClick={() =>
                              handleApproveHiddenDelete(partnerHiddenDeleteRequests)
                            }
                            className="text-xs h-7 px-3 rounded-xl font-semibold"
                          >
                            Setujui Hapus ({partnerHiddenDeleteRequests.length})
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Bar Pengajuan Hapus dari Saya yang Menunggu Persetujuan */}
                    {myHiddenDeleteRequests.length > 0 && (
                      <div className="mb-3 px-3 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-appText min-w-0">
                          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span>
                            Menunggu persetujuan {partnerDisplayName || "pasangan"} (
                            {myHiddenDeleteRequests.length} item)
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={isProcessingHiddenDelete}
                          onClick={() =>
                            handleCancelHiddenDelete(myHiddenDeleteRequests.map((i) => i.id))
                          }
                          className="text-xs font-semibold text-status-error hover:underline shrink-0 cursor-pointer"
                        >
                          Batalkan
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
                      {hiddenItems.map((item) => {
                        const isSelected = selectedItemIds.includes(item.id);
                        const signedSrc = hiddenSignedUrls[item.file_path];
                        const isDeleteRequestedByPartner =
                          Boolean(item.delete_requested_by) &&
                          item.delete_requested_by !== profile?.id;
                        const isDeleteRequestedByMe =
                          Boolean(item.delete_requested_by) &&
                          item.delete_requested_by === profile?.id;
                        return (
                          <div
                            key={item.id}
                            onClick={() =>
                              isSelectMode ? toggleSelectItem(item.id) : openViewer(item)
                            }
                            className={`relative aspect-square bg-surface-muted cursor-pointer overflow-hidden select-none active:opacity-85 transition-all ${
                              isSelectMode && isSelected ? "ring-2 ring-primary ring-inset" : ""
                            }`}
                          >
                            {item.file_type === "video" ? (
                              renderVideoTile(signedSrc, item.caption)
                            ) : signedSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={signedSrc}
                                alt={item.caption || "Privat"}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-surface-muted text-appText-light">
                                <ImageIcon className="h-5 w-5 opacity-40" />
                              </div>
                            )}

                            {(isDeleteRequestedByPartner || isDeleteRequestedByMe) && (
                              <span
                                className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-semibold shadow-xs ${
                                  isDeleteRequestedByPartner
                                    ? "bg-red-600/90 text-white"
                                    : "bg-amber-500/90 text-white"
                                }`}
                              >
                                {isDeleteRequestedByPartner ? "Minta Hapus" : "Menunggu"}
                              </span>
                            )}

                            {isSelectMode && (
                              <div
                                className={`absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center border transition-colors shadow-xs ${
                                  isSelected
                                    ? "bg-primary border-primary text-white"
                                    : "bg-black/40 border-white/80 text-transparent"
                                }`}
                              >
                                <Check className="h-3 w-3" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-center py-6 text-[11px] text-appText-light font-medium">
                      {photoCount} Foto{videoCount > 0 ? `, ${videoCount} Video` : ""}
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
              placeholder="Keterangan (opsional)"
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
              placeholder="Nama album"
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
              autoFocus
            />
          </div>
        </Modal>

        {/* iOS-STYLE FULLSCREEN MEDIA VIEWER */}
        {viewingItem &&
          typeof document !== "undefined" &&
          createPortal(
            <div className="fixed inset-0 z-[70] bg-black text-white select-none animate-in fade-in duration-150">
            {/* Top Bar */}
            <div
              className={`absolute top-0 inset-x-0 z-20 flex items-center justify-between p-4 pt-safe bg-gradient-to-b from-black/80 via-black/40 to-transparent transition-opacity duration-200 pointer-events-none ${
                isViewerUiHidden ? "opacity-0" : "opacity-100"
              }`}
            >
              <button
                onClick={closeViewer}
                className={`h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer ${
                  isViewerUiHidden ? "pointer-events-none" : "pointer-events-auto"
                }`}
              >
                <X className="h-5 w-5" />
              </button>

              <div className="text-center">
                <p className="text-xs font-semibold text-white/90">
                  {formatDateIndo(viewingItem.created_at)}
                  {viewingIndex >= 0 && currentDisplayedItems.length > 1 && (
                    <span className="text-white/55 font-normal">
                      {" "}
                      • {viewingIndex + 1}/{currentDisplayedItems.length}
                    </span>
                  )}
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
                  className={`h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer ${
                    isViewerUiHidden ? "pointer-events-none" : "pointer-events-auto"
                  }`}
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

            {/* Media Content (Fullscreen 100% + Tap Sembunyikan UI + Double-Tap Zoom + Swipe Kiri/Kanan) */}
            <div
              className="absolute inset-0 flex items-center justify-center overflow-hidden touch-pan-y"
              onClick={() => {
                if (viewingItem.file_type !== "video") {
                  handleViewerPhotoTap();
                }
              }}
              onTouchStart={(e) => {
                if ((e.target as HTMLElement)?.closest("video")) return;
                const t = e.touches[0];
                if (t) {
                  viewerTouchStartRef.current = { x: t.clientX, y: t.clientY };
                  viewerSwipedRef.current = false;
                }
              }}
              onTouchEnd={(e) => {
                if ((e.target as HTMLElement)?.closest("video")) return;
                const start = viewerTouchStartRef.current;
                viewerTouchStartRef.current = null;
                const t = e.changedTouches[0];
                if (!start || !t) return;
                const dx = t.clientX - start.x;
                const dy = t.clientY - start.y;
                if (!isViewerZoomed && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                  viewerSwipedRef.current = true;
                  if (dx < 0) navigateViewer("next");
                  else navigateViewer("prev");
                }
              }}
            >
              {!isViewerUiHidden && hasPrevViewerItem && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateViewer("prev");
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                  aria-label="Sebelumnya"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {!isViewerUiHidden && hasNextViewerItem && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateViewer("next");
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-black/45 hover:bg-black/70 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                  aria-label="Berikutnya"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}

              {viewingItem.is_hidden && !viewingUrl ? (
                <Spinner size="md" />
              ) : viewingItem.file_type === "video" ? (
                <video
                  key={viewingItem.id}
                  src={
                    viewingItem.is_hidden
                      ? viewingUrl
                      : getOptimizedMediaUrl(
                          viewingUrl || getPublicMediaUrl(viewingItem.file_path),
                          "view"
                        )
                  }
                  controls
                  playsInline
                  preload="metadata"
                  className="relative z-30 max-h-[68dvh] max-w-full w-auto"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={viewingItem.id}
                  src={
                    viewingItem.is_hidden
                      ? viewingUrl
                      : getOptimizedMediaUrl(
                          viewingUrl || getPublicMediaUrl(viewingItem.file_path),
                          "view"
                        )
                  }
                  alt={viewingItem.caption || "Foto"}
                  className={`object-contain transition-all duration-200 ease-out select-none ${
                    isViewerUiHidden
                      ? "max-h-[100dvh] max-w-[100vw] w-full h-full"
                      : "max-h-[84dvh] max-w-full"
                  } ${isViewerZoomed ? "scale-[2] cursor-zoom-out" : "scale-100 cursor-zoom-in"}`}
                />
              )}
            </div>

            {/* Bottom Bar */}
            <div
              className={`absolute bottom-0 inset-x-0 z-20 p-4 pb-safe space-y-3 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 pointer-events-none ${
                isViewerUiHidden ? "opacity-0" : "opacity-100"
              }`}
            >
              {viewingItem.caption && (
                <p className="text-center text-xs text-white/90 px-4 max-w-md mx-auto italic">
                  &ldquo;{viewingItem.caption}&rdquo;
                </p>
              )}

              <div
                className={`flex items-center justify-center gap-5 pt-1 flex-wrap ${
                  isViewerUiHidden ? "pointer-events-none" : "pointer-events-auto"
                }`}
              >
                <button
                  type="button"
                  disabled={isDownloadingSingle}
                  onClick={() => handleDownloadSingle(viewingItem)}
                  className="p-2 text-white/80 hover:text-white transition-colors flex items-center gap-1.5 text-xs cursor-pointer disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{isDownloadingSingle ? "Mengunduh..." : "Download"}</span>
                </button>
                {!viewingItem.is_hidden && (
                  <button
                    type="button"
                    onClick={() => setMovingItem(viewingItem)}
                    className="p-2 text-white/75 hover:text-white transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
                  >
                    <FolderInput className="h-4 w-4" />
                    <span>Pindah Album</span>
                  </button>
                )}
                {viewingItem.is_hidden &&
                viewingItem.delete_requested_by === profile?.id ? (
                  <button
                    type="button"
                    disabled={isProcessingHiddenDelete}
                    onClick={() => handleCancelHiddenDelete([viewingItem.id])}
                    className="p-2 text-amber-300 hover:text-amber-200 transition-colors flex items-center gap-1.5 text-xs cursor-pointer disabled:opacity-50"
                  >
                    <Clock className="h-4 w-4" />
                    <span>Batalkan Hapus</span>
                  </button>
                ) : viewingItem.is_hidden &&
                  viewingItem.delete_requested_by &&
                  viewingItem.delete_requested_by !== profile?.id ? (
                  <>
                    <button
                      type="button"
                      disabled={isProcessingHiddenDelete}
                      onClick={() => handleCancelHiddenDelete([viewingItem.id])}
                      className="p-2 text-white/75 hover:text-white transition-colors text-xs cursor-pointer disabled:opacity-50"
                    >
                      Tolak Hapus
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingHiddenDelete}
                      onClick={() => handleApproveHiddenDelete([viewingItem])}
                      className="px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Setujui Hapus</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isProcessingHiddenDelete}
                    onClick={() => handleDeleteItem(viewingItem)}
                    className="p-2 text-white/60 hover:text-red-400 transition-colors flex items-center gap-1.5 text-xs cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
            document.body
          )}

        {/* MODAL: Ubah Nama Album */}
        <Modal
          isOpen={Boolean(renamingFolder)}
          onClose={() => setRenamingFolder(null)}
          title="Ubah Nama Album"
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setRenamingFolder(null)}
                disabled={isRenamingFolder}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleRenameFolder}
                isLoading={isRenamingFolder}
                disabled={!renameFolderInput.trim()}
                className="text-xs"
              >
                Simpan
              </Button>
            </div>
          }
        >
          <form onSubmit={handleRenameFolder} className="py-2">
            <input
              type="text"
              value={renameFolderInput}
              onChange={(e) => setRenameFolderInput(e.target.value)}
              placeholder="Nama album baru"
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary placeholder:text-appText-light/60"
              autoFocus
            />
          </form>
        </Modal>

        {/* MODAL: Pindah ke Album (dari Fullscreen Viewer) */}
        <Modal
          isOpen={Boolean(movingItem)}
          onClose={() => !isMovingItem && setMovingItem(null)}
          title="Pindahkan ke Album"
          maxWidth="sm"
        >
          <div className="space-y-1.5 py-1 max-h-72 overflow-y-auto">
            <button
              type="button"
              disabled={isMovingItem}
              onClick={() => handleMoveItemToFolder(null)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                movingItem?.folder_id === null
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-border/60 bg-surface-muted/40 hover:bg-surface-muted text-appText"
              }`}
            >
              <span>Tanpa Album (Hanya di Semua)</span>
              {movingItem?.folder_id === null && <Check className="h-4 w-4" />}
            </button>

            {publicFolders.map((f) => {
              const isCurrent = movingItem?.folder_id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={isMovingItem}
                  onClick={() => handleMoveItemToFolder(f.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    isCurrent
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border/60 bg-surface-muted/40 hover:bg-surface-muted text-appText"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Folder className="h-4 w-4 shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </span>
                  {isCurrent && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </Modal>

        {/* MODAL: Pilih Foto Galeri untuk Dimasukkan ke Album */}
        <Modal
          isOpen={pickPhotosModalOpen}
          onClose={() => {
            if (!isMovingBatch) {
              setPickPhotosModalOpen(false);
              setSelectedPickIds([]);
            }
          }}
          title={selectedFolder ? `Pilih Foto untuk "${selectedFolder.name}"` : "Pilih Foto"}
          maxWidth="md"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => {
                  setPickPhotosModalOpen(false);
                  setSelectedPickIds([]);
                }}
                disabled={isMovingBatch}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleConfirmPickPhotos}
                isLoading={isMovingBatch}
                disabled={selectedPickIds.length === 0}
                className="text-xs"
              >
                Masukkan ({selectedPickIds.length})
              </Button>
            </div>
          }
        >
          {(() => {
            const availableItems = publicItems.filter((i) => i.folder_id !== selectedFolder?.id);
            if (availableItems.length === 0) {
              return (
                <p className="text-xs text-appText-light text-center py-8">
                  Semua foto &amp; video sudah berada di album ini.
                </p>
              );
            }
            return (
              <div className="grid grid-cols-3 gap-1.5 max-h-80 overflow-y-auto py-1">
                {availableItems.map((item) => {
                  const isSelected = selectedPickIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => togglePickPhoto(item.id)}
                      className={`relative aspect-square rounded-lg overflow-hidden bg-surface-muted border-2 transition-all cursor-pointer ${
                        isSelected ? "border-primary ring-2 ring-primary/30" : "border-transparent"
                      }`}
                    >
                      {item.file_type === "video" ? (
                        renderVideoTile(getPublicMediaUrl(item.file_path), item.caption)
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getOptimizedMediaUrl(getPublicMediaUrl(item.file_path), "thumb")}
                          alt={item.caption || "Foto"}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      )}
                      <div
                        className={`absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center border transition-colors ${
                          isSelected
                            ? "bg-primary border-primary text-white"
                            : "bg-black/40 border-white/70 text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </Modal>

        {/* MODAL: Pindah Massal dari Mode Pilih */}
        <Modal
          isOpen={batchMoveModalOpen}
          onClose={() => !isBatchMoving && setBatchMoveModalOpen(false)}
          title={`Pindahkan ${selectedItemIds.length} Item ke Album`}
          maxWidth="sm"
        >
          <div className="space-y-1.5 py-1 max-h-72 overflow-y-auto">
            <button
              type="button"
              disabled={isBatchMoving}
              onClick={() => handleBatchMoveToFolder(null)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-border/60 bg-surface-muted/40 hover:bg-surface-muted text-xs font-medium text-appText transition-colors cursor-pointer"
            >
              <span>Tanpa Album (Hanya di Semua)</span>
            </button>

            {publicFolders.map((f) => (
              <button
                key={f.id}
                type="button"
                disabled={isBatchMoving}
                onClick={() => handleBatchMoveToFolder(f.id)}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border/60 bg-surface-muted/40 hover:bg-surface-muted text-xs font-medium text-appText transition-colors cursor-pointer"
              >
                <Folder className="h-4 w-4 shrink-0" />
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>
        </Modal>

        {/* MODAL: Ubah Sandi Hidden Vault */}
        <Modal
          isOpen={changePasswordModalOpen}
          onClose={() => {
            if (!isChangingPassword) {
              setChangePasswordModalOpen(false);
              setCurrentPasswordInput("");
              setChangeNewPassword("");
              setChangeConfirmPassword("");
            }
          }}
          title="Ubah Sandi Hidden Vault"
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => {
                  setChangePasswordModalOpen(false);
                  setCurrentPasswordInput("");
                  setChangeNewPassword("");
                  setChangeConfirmPassword("");
                }}
                disabled={isChangingPassword}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleChangeHiddenPassword}
                isLoading={isChangingPassword}
                disabled={
                  hasPendingPasswordChange ||
                  !currentPasswordInput ||
                  !changeStrength.isValid ||
                  !changeConfirmPassword
                }
                className="text-xs"
              >
                Ajukan Ganti Sandi
              </Button>
            </div>
          }
        >
          <form onSubmit={handleChangeHiddenPassword} className="space-y-3 py-1">
            <p className="text-[11px] text-appText-light leading-relaxed">
              Sandi baru hanya akan aktif setelah disetujui oleh{" "}
              {partnerDisplayName || "pasanganmu"}.
            </p>
            <div className="relative">
              <input
                type={showChangePassword ? "text" : "password"}
                placeholder="Sandi Hidden Vault saat ini"
                value={currentPasswordInput}
                onChange={(e) => setCurrentPasswordInput(e.target.value)}
                className="w-full bg-surface-muted/60 border border-border/80 rounded-xl pl-3 pr-10 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
                autoFocus
                required
              />
              <button
                type="button"
                onClick={() => setShowChangePassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-appText-light hover:text-appText p-1 cursor-pointer"
                tabIndex={-1}
              >
                {showChangePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <input
              type={showChangePassword ? "text" : "password"}
              placeholder="Sandi baru yang kuat"
              value={changeNewPassword}
              onChange={(e) => setChangeNewPassword(e.target.value)}
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
              required
            />

            {renderStrengthChecklist(changeStrength)}

            <input
              type={showChangePassword ? "text" : "password"}
              placeholder="Ulangi sandi baru"
              value={changeConfirmPassword}
              onChange={(e) => setChangeConfirmPassword(e.target.value)}
              className="w-full bg-surface-muted/60 border border-border/80 rounded-xl px-3 py-2 text-sm text-appText focus:outline-hidden focus:ring-1 focus:ring-primary"
              required
            />
          </form>
        </Modal>
      </div>
  );
}
