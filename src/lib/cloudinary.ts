import { createClient } from "@/lib/supabase/client";
import { APP_CONFIG } from "@/lib/constants";

/**
 * Helper upload & hapus media publik (Opsi A - Hybrid).
 * Menggunakan Cloudinary untuk Vault Umum, Story, Feed, dan Avatar.
 * Jika env Cloudinary belum diisi, otomatis fallback ke bucket `public_vault` Supabase.
 * Hidden Vault tetap eksklusif menggunakan bucket privat `hidden_vault` Supabase + Signed URL.
 */

export interface CloudinaryUploadResult {
  configured: boolean;
  url?: string;
}

export async function uploadToCloudinary(
  file: File,
  folder: string
): Promise<CloudinaryUploadResult> {
  const sigRes = await fetch("/api/media/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder }),
  });

  if (!sigRes.ok) {
    const errData = await sigRes.json().catch(() => ({}));
    throw new Error(errData.error || "Gagal mendapatkan izin upload media");
  }

  const sigData = await sigRes.json();
  if (!sigData.configured) {
    return { configured: false };
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sigData.apiKey);
  formData.append("timestamp", String(sigData.timestamp));
  formData.append("folder", sigData.folder);
  formData.append("signature", sigData.signature);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${sigData.cloudName}/auto/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const uploadData = await uploadRes.json();
  if (!uploadRes.ok || !uploadData.secure_url) {
    throw new Error(uploadData?.error?.message || "Gagal mengunggah media ke Cloudinary");
  }

  return {
    configured: true,
    url: uploadData.secure_url as string,
  };
}

export async function uploadPublicMedia(
  file: File,
  cloudinaryFolder: string,
  supabaseFallbackPath: string
): Promise<string> {
  const cloudRes = await uploadToCloudinary(file, cloudinaryFolder);
  if (cloudRes.configured && cloudRes.url) {
    return cloudRes.url;
  }

  const supabase = createClient();
  const { error: uploadError } = await supabase.storage
    .from(APP_CONFIG.storage.publicVaultBucket)
    .upload(supabaseFallbackPath, file, { cacheControl: "3600", upsert: true });

  if (uploadError) throw new Error(uploadError.message);

  const { data: urlData } = supabase.storage
    .from(APP_CONFIG.storage.publicVaultBucket)
    .getPublicUrl(supabaseFallbackPath);

  return urlData.publicUrl;
}

export function isCloudinaryUrl(url?: string | null): boolean {
  return Boolean(url && url.includes("res.cloudinary.com"));
}

export function getOptimizedMediaUrl(
  url: string,
  preset: "thumb" | "view" | "original" = "original"
): string {
  if (!url || preset === "original" || !isCloudinaryUrl(url)) {
    return url;
  }

  if (url.includes("/image/upload/")) {
    const transform =
      preset === "thumb"
        ? "w_600,c_limit,f_auto,q_auto"
        : "w_1920,c_limit,f_auto,q_auto:best";
    return url.replace("/image/upload/", `/image/upload/${transform}/`);
  }

  if (url.includes("/video/upload/")) {
    const transform =
      preset === "thumb"
        ? "w_600,c_limit,f_auto,q_auto"
        : "f_auto,q_auto";
    return url.replace("/video/upload/", `/video/upload/${transform}/`);
  }

  return url;
}

export function getVideoThumbnailUrl(url: string): string | null {
  if (!url || !isCloudinaryUrl(url) || !url.includes("/video/upload/")) {
    return null;
  }
  const transformed = url.replace(
    "/video/upload/",
    "/video/upload/so_0,w_600,c_limit,f_jpg,q_auto/"
  );
  return /\.[a-zA-Z0-9]+(\?.*)?$/.test(transformed)
    ? transformed.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, ".jpg$1")
    : `${transformed}.jpg`;
}

export async function deleteFromCloudinary(url: string): Promise<void> {
  if (!isCloudinaryUrl(url)) return;

  await fetch("/api/media/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  }).catch(() => {
    // Abaikan error hapus media agar tidak memblokir penghapusan metadata DB
  });
}
