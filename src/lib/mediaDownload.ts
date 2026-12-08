/**
 * Helper download file media kualitas asli 100% (tanpa kompresi ulang)
 * dan pembuat arsip .zip murni di browser untuk unduhan banyak file sekaligus.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createStoreZip(entries: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // compression: 0 = Store (tanpa ubah kualitas)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0, true); // mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // extra length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // compression: Store
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => new Uint8Array(u)),
    ...centralParts.map((u) => new Uint8Array(u)),
    new Uint8Array(eocd),
  ];
  return new Blob(blobParts, { type: "application/zip" });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function guessFileExtension(
  url: string,
  contentType: string | null,
  isVideo: boolean
): string {
  const mime = (contentType || "").toLowerCase().split(";")[0].trim();
  const mimeMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/webm": "webm",
  };
  if (mimeMap[mime]) return mimeMap[mime];

  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.([a-zA-Z0-9]{2,5})$/);
    if (match?.[1]) return match[1].toLowerCase();
  } catch {
    // ignore invalid URL
  }
  return isVideo ? "mp4" : "jpg";
}

function buildAttachmentFallbackUrl(url: string): string {
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/fl_attachment/");
  }
  return url;
}

function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function buildShareableFile(blob: Blob, filename: string, isVideo: boolean): File {
  const mime =
    blob.type && blob.type !== "application/octet-stream"
      ? blob.type
      : isVideo
      ? "video/mp4"
      : "image/jpeg";
  return new File([blob], filename, { type: mime, lastModified: Date.now() });
}

async function tryNativeShareFiles(
  files: File[]
): Promise<"shared" | "aborted" | "unsupported"> {
  if (!isMobileDevice()) return "unsupported";
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return "unsupported";
  }

  try {
    if (!navigator.canShare({ files })) {
      return "unsupported";
    }
    await navigator.share({ files });
    return "shared";
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      return "aborted";
    }
    return "unsupported";
  }
}

export async function downloadSingleOriginalMedia(
  url: string,
  filenameBase: string,
  isVideo: boolean
): Promise<void> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Fetch failed");
    const blob = await res.blob();
    const ext = guessFileExtension(url, res.headers.get("content-type"), isVideo);
    const filename = `${filenameBase}.${ext}`;

    // Di HP (iOS/Android), buka Share Sheet agar bisa langsung pilih "Save Image / Save Video" ke Galeri
    const shareResult = await tryNativeShareFiles([
      buildShareableFile(blob, filename, isVideo),
    ]);
    if (shareResult === "shared" || shareResult === "aborted") {
      return;
    }

    triggerBlobDownload(blob, filename);
  } catch {
    const fallbackUrl = buildAttachmentFallbackUrl(url);
    const a = document.createElement("a");
    a.href = fallbackUrl;
    a.download = `${filenameBase}.${isVideo ? "mp4" : "jpg"}`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export async function downloadMultipleOriginalMediaAsZip(
  items: { url: string; filenameBase: string; isVideo: boolean }[],
  zipFilename: string = "kala-kenangan.zip"
): Promise<void> {
  const usedNames = new Map<string, number>();
  const downloaded: { name: string; blob: Blob; isVideo: boolean }[] = [];

  for (const item of items) {
    try {
      const res = await fetch(item.url);
      if (!res.ok) continue;
      const blob = await res.blob();
      const ext = guessFileExtension(item.url, res.headers.get("content-type"), item.isVideo);
      const baseKey = `${item.filenameBase}.${ext}`;
      const count = usedNames.get(baseKey) || 0;
      usedNames.set(baseKey, count + 1);
      const finalName = count === 0 ? baseKey : `${item.filenameBase}-${count}.${ext}`;
      downloaded.push({ name: finalName, blob, isVideo: item.isVideo });
    } catch {
      // Lewati item yang gagal diambil
    }
  }

  if (downloaded.length === 0) {
    throw new Error("Gagal mengunduh file asli.");
  }

  // Di HP, kirim langsung file asli ke Share Sheet agar bisa disimpan sekaligus ke Galeri/Photos
  const shareFiles = downloaded.map((d) =>
    buildShareableFile(d.blob, d.name, d.isVideo)
  );
  const shareResult = await tryNativeShareFiles(shareFiles);
  if (shareResult === "shared" || shareResult === "aborted") {
    return;
  }

  const zipEntries: { name: string; data: Uint8Array }[] = await Promise.all(
    downloaded.map(async (d) => ({
      name: d.name,
      data: new Uint8Array(await d.blob.arrayBuffer()),
    }))
  );

  const zipBlob = createStoreZip(zipEntries);
  triggerBlobDownload(zipBlob, zipFilename);
}
