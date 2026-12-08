const MAX_DIMENSION = 2048;
const SIZE_THRESHOLD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB
const JPEG_QUALITY = 0.88;

/**
 * Gently compresses large photos in the browser (max 2048px, 88% quality)
 * while keeping crisp mobile quality. Skips small files, GIFs, SVGs, and videos.
 */
export async function compressImageIfNeeded(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  if (!file.type.startsWith("image/")) return file;
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });

      const needsResize =
        img.naturalWidth > MAX_DIMENSION || img.naturalHeight > MAX_DIMENSION;
      const needsCompress = file.size > SIZE_THRESHOLD_BYTES;

      if (!needsResize && !needsCompress) {
        return file;
      }

      const scale = needsResize
        ? Math.min(MAX_DIMENSION / img.naturalWidth, MAX_DIMENSION / img.naturalHeight)
        : 1;
      const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const outputMime =
        file.type === "image/webp" ? "image/webp" : "image/jpeg";
      const outputExt = outputMime === "image/webp" ? "webp" : "jpg";

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), outputMime, JPEG_QUALITY)
      );

      if (!blob || blob.size >= file.size) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], `${baseName}.${outputExt}`, {
        type: outputMime,
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
