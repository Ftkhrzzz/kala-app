import { createClient } from "@/lib/supabase/client";
import { VaultFolder, VaultItem } from "@/types/database";
import { APP_CONFIG } from "@/lib/constants";
import { uploadPublicMedia, isCloudinaryUrl, deleteFromCloudinary } from "@/lib/cloudinary";
import { compressImageIfNeeded } from "@/lib/imageCompress";
import { hashString } from "@/lib/utils";
import {
  getCached,
  setCached,
  HIDDEN_SIGNED_URLS_CACHE_KEY,
  CachedSignedUrlEntry,
} from "@/lib/appCache";

const SIGNED_URL_REUSE_TTL_MS = 45 * 60 * 1000; // Reuse presigned URL for 45 min (out of 60 min validity) so browser cache hits instantly

const MIME_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  webm: "video/webm",
  "3gp": "video/3gpp",
  mkv: "video/x-matroska",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
};

function inferMimeType(file: File, ext: string): string {
  if (file.type && file.type !== "application/octet-stream") {
    return file.type;
  }
  return MIME_BY_EXT[ext.toLowerCase()] || "application/octet-stream";
}

function isR2Path(filePath: string): boolean {
  return filePath.startsWith("r2:");
}

export async function getVaultFolders(coupleId: string): Promise<VaultFolder[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("vault_folders")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as VaultFolder[]) || [];
}

export async function createVaultFolder(
  coupleId: string,
  name: string,
  isHidden: boolean = false
): Promise<VaultFolder> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("vault_folders")
    .insert({
      couple_id: coupleId,
      name: name.trim(),
      is_hidden: isHidden,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as VaultFolder;
}

export async function getVaultItems(
  coupleId: string,
  folderId?: string | null,
  isHidden: boolean = false
): Promise<VaultItem[]> {
  const supabase = createClient();
  let query = supabase
    .from("vault_items")
    .select("*")
    .eq("couple_id", coupleId)
    .eq("is_hidden", isHidden)
    .order("created_at", { ascending: false });

  if (folderId) {
    query = query.eq("folder_id", folderId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as VaultItem[]) || [];
}

export async function uploadVaultFile(
  file: File,
  coupleId: string,
  folderId?: string | null,
  isHidden: boolean = false,
  caption?: string
): Promise<VaultItem> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const fileExt = file.name.split(".").pop() || "";
  const fileName = `${coupleId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt || "bin"}`;
  const isVideoFile =
    file.type.startsWith("video") || /^(mp4|mov|m4v|webm|3gp|mkv)$/i.test(fileExt);
  const fileType: "image" | "video" = isVideoFile ? "video" : "image";

  let storedPath: string;
  if (isHidden) {
    // Kompresi foto halus di browser (video tetap kualitas asli)
    const fileToUpload =
      fileType === "image" ? await compressImageIfNeeded(file) : file;
    const uploadExt = fileToUpload.name.split(".").pop() || fileExt || "bin";
    const uploadName = `${coupleId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${uploadExt}`;
    const contentType = inferMimeType(fileToUpload, uploadExt);

    // Prioritaskan Cloudflare R2 privat (Presigned URL); fallback ke Supabase jika R2 belum disetel
    const presignRes = await fetch("/api/r2/presign-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        coupleId,
        fileExt: uploadExt,
        contentType,
      }),
    });

    if (presignRes.ok) {
      const presignData = await presignRes.json();
      if (presignData?.configured && presignData?.uploadUrl && presignData?.storedPath) {
        const putRes = await fetch(presignData.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": contentType,
          },
          body: fileToUpload,
        });
        if (!putRes.ok) {
          throw new Error("Upload ke Cloudflare R2 gagal");
        }
        storedPath = presignData.storedPath;
      } else {
        const { error: uploadError } = await supabase.storage
          .from(APP_CONFIG.storage.hiddenVaultBucket)
          .upload(uploadName, fileToUpload, {
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) throw new Error(`Upload file gagal: ${uploadError.message}`);
        storedPath = uploadName;
      }
    } else {
      const errJson = await presignRes.json().catch(() => ({}));
      throw new Error(errJson?.error || "Gagal menyiapkan upload Hidden Vault");
    }
  } else {
    // Vault Umum menggunakan Cloudinary (dengan fallback ke Supabase public_vault)
    storedPath = await uploadPublicMedia(file, `kala/vault/${coupleId}`, fileName);
  }

  // Insert database record
  const { data, error: dbError } = await supabase
    .from("vault_items")
    .insert({
      couple_id: coupleId,
      folder_id: folderId || null,
      uploader_id: user.id,
      file_path: storedPath,
      file_type: fileType,
      caption: caption || null,
      is_hidden: isHidden,
    })
    .select()
    .single();

  if (dbError) throw new Error(`Simpan metadata gagal: ${dbError.message}`);
  return data as VaultItem;
}

export function getPublicMediaUrl(filePath: string): string {
  if (filePath.startsWith("http") || filePath.startsWith("blob:") || filePath.startsWith("data:")) {
    return filePath;
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  return `${supabaseUrl}/storage/v1/object/public/${APP_CONFIG.storage.publicVaultBucket}/${filePath}`;
}

export async function getVaultMediaUrl(
  filePath: string,
  isHidden: boolean = false
): Promise<string> {
  if (filePath.startsWith("http") || filePath.startsWith("blob:") || filePath.startsWith("data:")) {
    return filePath;
  }

  const supabase = createClient();
  const bucket = isHidden
    ? APP_CONFIG.storage.hiddenVaultBucket
    : APP_CONFIG.storage.publicVaultBucket;

  if (isHidden) {
    if (isR2Path(filePath)) {
      const urls = await getHiddenVaultSignedUrls([filePath]);
      return urls[filePath] || "";
    }
    // For legacy Supabase hidden vault, generate signed URL for 1 hour
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, 3600);
    if (error || !data) return "";
    return data.signedUrl;
  } else {
    // For public vault
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }
}

export async function deleteVaultItem(
  itemId: string,
  filePath: string,
  isHidden: boolean = false
): Promise<void> {
  const supabase = createClient();
  // Delete from storage (R2 untuk Hidden Vault baru, Cloudinary untuk Vault Umum, Supabase untuk legacy)
  if (isHidden && isR2Path(filePath)) {
    await fetch("/api/r2/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: [filePath] }),
    });
  } else if (!isHidden && isCloudinaryUrl(filePath)) {
    await deleteFromCloudinary(filePath);
  } else {
    const bucket = isHidden
      ? APP_CONFIG.storage.hiddenVaultBucket
      : APP_CONFIG.storage.publicVaultBucket;
    const publicPrefix = `/storage/v1/object/public/${bucket}/`;
    const storageKey = filePath.includes(publicPrefix)
      ? filePath.split(publicPrefix)[1]
      : filePath;
    await supabase.storage.from(bucket).remove([storageKey]);
  }

  // Delete record
  const { error } = await supabase
    .from("vault_items")
    .delete()
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

export async function deleteMultipleVaultItems(items: VaultItem[]): Promise<void> {
  if (items.length === 0) return;

  const supabase = createClient();
  const bucketPaths: Record<string, string[]> = {};
  const r2Paths: string[] = [];

  await Promise.all(
    items.map(async (item) => {
      if (item.is_hidden && isR2Path(item.file_path)) {
        r2Paths.push(item.file_path);
      } else if (!item.is_hidden && isCloudinaryUrl(item.file_path)) {
        await deleteFromCloudinary(item.file_path);
      } else {
        const bucket = item.is_hidden
          ? APP_CONFIG.storage.hiddenVaultBucket
          : APP_CONFIG.storage.publicVaultBucket;
        const publicPrefix = `/storage/v1/object/public/${bucket}/`;
        const storageKey = item.file_path.includes(publicPrefix)
          ? item.file_path.split(publicPrefix)[1]
          : item.file_path;
        if (!bucketPaths[bucket]) bucketPaths[bucket] = [];
        bucketPaths[bucket].push(storageKey);
      }
    })
  );

  if (r2Paths.length > 0) {
    await fetch("/api/r2/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: r2Paths }),
    });
  }

  await Promise.all(
    Object.entries(bucketPaths).map(([bucket, paths]) =>
      supabase.storage.from(bucket).remove(paths)
    )
  );

  const { error } = await supabase
    .from("vault_items")
    .delete()
    .in(
      "id",
      items.map((i) => i.id)
    );

  if (error) throw new Error(error.message);
}

export async function getHighlightVaultItems(coupleId: string): Promise<VaultItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("vault_items")
    .select("*")
    .eq("couple_id", coupleId)
    .eq("is_hidden", false)
    .eq("is_highlight", true)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as VaultItem[]) || [];
}

export async function toggleHighlightVaultItem(
  itemId: string,
  isHighlight: boolean
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({ is_highlight: isHighlight })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

export async function renameVaultFolder(
  folderId: string,
  newName: string
): Promise<VaultFolder> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("vault_folders")
    .update({ name: newName.trim() })
    .eq("id", folderId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as VaultFolder;
}

export async function deleteVaultFolder(folderId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_folders")
    .delete()
    .eq("id", folderId);

  if (error) throw new Error(error.message);
}

export async function moveVaultItemToFolder(
  itemId: string,
  folderId: string | null
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({ folder_id: folderId })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

export async function moveMultipleVaultItemsToFolder(
  itemIds: string[],
  folderId: string | null
): Promise<void> {
  if (itemIds.length === 0) return;
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({ folder_id: folderId })
    .in("id", itemIds);

  if (error) throw new Error(error.message);
}

export interface HiddenPasswordCheck {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  isValid: boolean;
}

export function validateStrongHiddenPassword(password: string): HiddenPasswordCheck {
  const trimmed = password.trim();
  const minLength = trimmed.length >= 8;
  const hasUpper = /[A-Z]/.test(trimmed);
  const hasLower = /[a-z]/.test(trimmed);
  const hasNumber = /[0-9]/.test(trimmed);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(trimmed);
  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSymbol,
    isValid: minLength && hasUpper && hasLower && hasNumber && hasSymbol,
  };
}

export async function setHiddenVaultPassword(
  coupleId: string,
  password: string
): Promise<string> {
  const check = validateStrongHiddenPassword(password);
  if (!check.isValid) {
    throw new Error(
      "Sandi wajib minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, angka, dan simbol."
    );
  }

  const supabase = createClient();
  const passwordHash = await hashString(password);
  const { error } = await supabase
    .from("couples")
    .update({ hidden_vault_password_hash: passwordHash })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
  return passwordHash;
}

export async function requestChangeHiddenVaultPassword(
  coupleId: string,
  newPassword: string,
  requesterId: string
): Promise<void> {
  const check = validateStrongHiddenPassword(newPassword);
  if (!check.isValid) {
    throw new Error(
      "Sandi wajib minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, angka, dan simbol."
    );
  }

  const supabase = createClient();
  const pendingHash = await hashString(newPassword);
  const { error } = await supabase
    .from("couples")
    .update({
      pending_hidden_password_hash: pendingHash,
      hidden_password_change_requested_by: requesterId,
      hidden_password_change_requested_at: new Date().toISOString(),
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
}

export async function cancelChangeHiddenVaultPassword(coupleId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couples")
    .update({
      pending_hidden_password_hash: null,
      hidden_password_change_requested_by: null,
      hidden_password_change_requested_at: null,
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
}

export async function approveChangeHiddenVaultPassword(
  coupleId: string,
  pendingHash: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couples")
    .update({
      hidden_vault_password_hash: pendingHash,
      pending_hidden_password_hash: null,
      hidden_password_change_requested_by: null,
      hidden_password_change_requested_at: null,
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
}

export async function verifyHiddenVaultPassword(
  password: string,
  expectedHash: string
): Promise<boolean> {
  const candidateHash = await hashString(password);
  return candidateHash === expectedHash;
}

export async function getHiddenVaultSignedUrls(
  filePaths: string[]
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (filePaths.length === 0) return result;

  const now = Date.now();
  const cachedMap =
    getCached<Record<string, CachedSignedUrlEntry>>(HIDDEN_SIGNED_URLS_CACHE_KEY) || {};
  const r2Paths: string[] = [];
  const supabaseKeys: string[] = [];

  for (const path of filePaths) {
    if (path.startsWith("http") || path.startsWith("blob:") || path.startsWith("data:")) {
      result[path] = path;
    } else if (path) {
      const cached = cachedMap[path];
      if (cached && cached.expiresAt > now) {
        result[path] = cached.url;
      } else if (isR2Path(path)) {
        r2Paths.push(path);
      } else {
        supabaseKeys.push(path);
      }
    }
  }

  const nextCachedMap: Record<string, CachedSignedUrlEntry> = { ...cachedMap };
  let cacheChanged = false;
  const nextExpiry = Date.now() + SIGNED_URL_REUSE_TTL_MS;

  await Promise.all([
    r2Paths.length > 0
      ? fetch("/api/r2/presign-view", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paths: r2Paths }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.urls && typeof data.urls === "object") {
              for (const [p, u] of Object.entries(data.urls as Record<string, string>)) {
                if (u) {
                  result[p] = u;
                  nextCachedMap[p] = { url: u, expiresAt: nextExpiry };
                  cacheChanged = true;
                }
              }
            }
          })
          .catch(() => {})
      : Promise.resolve(),
    supabaseKeys.length > 0
      ? (async () => {
          const supabase = createClient();
          const { data, error } = await supabase.storage
            .from(APP_CONFIG.storage.hiddenVaultBucket)
            .createSignedUrls(supabaseKeys, 3600);

          if (error || !data) {
            console.error("Failed to generate legacy hidden vault signed URLs:", error);
            return;
          }
          for (const entry of data) {
            if (entry.path && entry.signedUrl) {
              result[entry.path] = entry.signedUrl;
              nextCachedMap[entry.path] = {
                url: entry.signedUrl,
                expiresAt: nextExpiry,
              };
              cacheChanged = true;
            }
          }
        })()
      : Promise.resolve(),
  ]);

  if (cacheChanged) {
    setCached(HIDDEN_SIGNED_URLS_CACHE_KEY, nextCachedMap);
  }

  return result;
}

export async function migrateHiddenVaultToR2(
  coupleId: string
): Promise<{ migrated: number; failed: number; total: number }> {
  const res = await fetch("/api/r2/migrate-supabase", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ coupleId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Gagal memindahkan file ke Cloudflare R2");
  }
  return {
    migrated: Number(data?.migrated || 0),
    failed: Number(data?.failed || 0),
    total: Number(data?.total || 0),
  };
}

export async function requestDeleteHiddenVaultItems(
  itemIds: string[],
  requesterId: string
): Promise<void> {
  if (itemIds.length === 0) return;
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({
      delete_requested_by: requesterId,
      delete_requested_at: new Date().toISOString(),
    })
    .in("id", itemIds)
    .eq("is_hidden", true);

  if (error) throw new Error(error.message);
}

export async function cancelDeleteHiddenVaultItems(itemIds: string[]): Promise<void> {
  if (itemIds.length === 0) return;
  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({
      delete_requested_by: null,
      delete_requested_at: null,
    })
    .in("id", itemIds)
    .eq("is_hidden", true);

  if (error) throw new Error(error.message);
}

export async function confirmDeleteHiddenVaultItems(items: VaultItem[]): Promise<void> {
  const approvedItems = items.filter((i) => i.is_hidden && Boolean(i.delete_requested_by));
  if (approvedItems.length === 0) return;
  await deleteMultipleVaultItems(approvedItems);
}

