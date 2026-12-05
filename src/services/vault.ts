import { createClient } from "@/lib/supabase/client";
import { VaultFolder, VaultItem } from "@/types/database";
import { APP_CONFIG } from "@/lib/constants";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";
import { uploadPublicMedia, isCloudinaryUrl, deleteFromCloudinary } from "@/lib/cloudinary";

export async function getVaultFolders(coupleId: string): Promise<VaultFolder[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.vaultFolders;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const folder: VaultFolder = {
      id: `vf-${Date.now()}`,
      couple_id: coupleId,
      name: name.trim(),
      is_hidden: isHidden,
      created_at: new Date().toISOString(),
    };
    store.vaultFolders.push(folder);
    saveMockStore(store);
    return folder;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    return store.vaultItems.filter((i) => {
      const matchHidden = i.is_hidden === isHidden;
      const matchFolder = folderId ? i.folder_id === folderId : true;
      return matchHidden && matchFolder;
    });
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    // Convert file to object URL for demo mode
    const previewUrl = URL.createObjectURL(file);
    const item: VaultItem = {
      id: `vi-${Date.now()}`,
      couple_id: coupleId,
      folder_id: folderId || null,
      uploader_id: me.id,
      file_path: previewUrl,
      file_type: file.type.startsWith("video") ? "video" : "image",
      caption: caption || null,
      is_hidden: isHidden,
      created_at: new Date().toISOString(),
    };
    store.vaultItems.unshift(item);
    saveMockStore(store);
    return item;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const fileExt = file.name.split(".").pop();
  const fileName = `${coupleId}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
  const fileType: "image" | "video" = file.type.startsWith("video") ? "video" : "image";

  let storedPath: string;
  if (isHidden) {
    // Hidden Vault tetap menggunakan bucket privat Supabase + Signed URL
    const { error: uploadError } = await supabase.storage
      .from(APP_CONFIG.storage.hiddenVaultBucket)
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw new Error(`Upload file gagal: ${uploadError.message}`);
    storedPath = fileName;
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
  if (isMockMode() || filePath.startsWith("http") || filePath.startsWith("blob:") || filePath.startsWith("data:")) {
    return filePath;
  }

  const supabase = createClient();
  const bucket = isHidden
    ? APP_CONFIG.storage.hiddenVaultBucket
    : APP_CONFIG.storage.publicVaultBucket;

  if (isHidden) {
    // For hidden vault, generate signed URL for 1 hour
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
  if (isMockMode()) {
    const store = getMockStore();
    store.vaultItems = store.vaultItems.filter((i) => i.id !== itemId);
    saveMockStore(store);
    return;
  }

  const supabase = createClient();
  // Delete from storage (Cloudinary untuk Vault Umum, Supabase untuk Hidden Vault/legacy)
  if (!isHidden && isCloudinaryUrl(filePath)) {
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

export async function getHighlightVaultItems(coupleId: string): Promise<VaultItem[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.vaultItems.filter((i) => !i.is_hidden && i.is_highlight);
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const item = store.vaultItems.find((i) => i.id === itemId);
    if (item) {
      item.is_highlight = isHighlight;
      saveMockStore(store);
    }
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("vault_items")
    .update({ is_highlight: isHighlight })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

