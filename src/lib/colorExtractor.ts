/**
 * Kala Color Extractor
 * Menganalisis foto latar (wallpaper) untuk ekstraksi warna dominan/vibrant
 * dan mendeteksi apakah foto tersebut dominan gelap (dark) atau terang (light).
 */

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), s, l];
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h /= 360;
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function componentToHex(c: number): string {
  const hex = Math.max(0, Math.min(255, Math.round(c))).toString(16);
  return hex.length === 1 ? "0" + hex : hex;
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`.toUpperCase();
}

export interface ImageThemeAnalysis {
  isDark: boolean;
  dominantHex: string;
  avgLuminance: number;
}

export function analyzeCanvasTheme(canvas: HTMLCanvasElement): ImageThemeAnalysis {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { isDark: false, dominantHex: "#6B46C1", avgLuminance: 180 };
  }

  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  let totalLuminance = 0;
  let sampleCount = 0;

  // 12 hue buckets (0..30, 30..60, ..., 330..360)
  const buckets: { count: number; sumR: number; sumG: number; sumB: number; maxSat: number }[] = Array.from(
    { length: 12 },
    () => ({ count: 0, sumR: 0, sumG: 0, sumB: 0, maxSat: 0 })
  );

  const step = Math.max(1, Math.floor((width * height) / 1200));

  for (let i = 0; i < imgData.length; i += step * 4) {
    const r = imgData[i];
    const g = imgData[i + 1];
    const b = imgData[i + 2];
    const a = imgData[i + 3];
    if (a < 128) continue; // Abaikan pixel transparan

    // Perceived luminance (ITU-R BT.601)
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    totalLuminance += lum;
    sampleCount++;

    const [h, s, l] = rgbToHsl(r, g, b);

    // Cari pixel yang berwarna (bukan abu-abu pudar, bukan hitam pekat, bukan putih silau)
    if (s >= 0.22 && l >= 0.18 && l <= 0.85) {
      const bucketIdx = Math.min(11, Math.floor(h / 30));
      const bkt = buckets[bucketIdx];
      const weight = Math.round(s * 10);
      bkt.count += weight;
      bkt.sumR += r * weight;
      bkt.sumG += g * weight;
      bkt.sumB += b * weight;
      if (s > bkt.maxSat) bkt.maxSat = s;
    }
  }

  const avgLuminance = sampleCount > 0 ? totalLuminance / sampleCount : 180;
  const isDark = avgLuminance < 128;

  // Temukan bucket hue dengan bobot kepekatan warna tertinggi
  let bestBucket = buckets[0];
  for (let i = 1; i < buckets.length; i++) {
    if (buckets[i].count > bestBucket.count) {
      bestBucket = buckets[i];
    }
  }

  let dominantHex = "#6B46C1"; // Default Kala purple
  if (bestBucket.count > 0) {
    const r = Math.round(bestBucket.sumR / bestBucket.count);
    const g = Math.round(bestBucket.sumG / bestBucket.count);
    const b = Math.round(bestBucket.sumB / bestBucket.count);

    // Normalisasi tingkat keterangan agar kontras dan terbaca di UI
    const [h, s] = rgbToHsl(r, g, b);
    const targetL = isDark ? 0.62 : 0.44;
    const targetS = Math.max(0.48, Math.min(0.85, s));
    const [normR, normG, normB] = hslToRgb(h, targetS, targetL);
    dominantHex = rgbToHex(normR, normG, normB);
  }

  return { isDark, dominantHex, avgLuminance };
}

/**
 * Menganalisis data URL gambar secara asinkron
 */
export async function analyzeImageDataUrl(dataUrl: string): Promise<ImageThemeAnalysis> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ isDark: false, dominantHex: "#6B46C1", avgLuminance: 180 });
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(analyzeCanvasTheme(canvas));
    };
    img.onerror = () => {
      resolve({ isDark: false, dominantHex: "#6B46C1", avgLuminance: 180 });
    };
    img.src = dataUrl;
  });
}
