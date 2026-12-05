import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";

function extractCloudinaryPublicId(url: string): { publicId: string; resourceType: "image" | "video" } | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes("cloudinary.com")) return null;

    const resourceType: "image" | "video" = parsed.pathname.includes("/video/upload/")
      ? "video"
      : "image";

    const uploadMarker = "/upload/";
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx === -1) return null;

    let remainder = parsed.pathname.slice(idx + uploadMarker.length);
    const segments = remainder.split("/").filter(Boolean);

    // Lewati segmen transformasi jika ada hingga ketemu segmen versi (v123456...) atau folder kala/
    const versionIdx = segments.findIndex((seg) => /^v\d+$/.test(seg));
    if (versionIdx !== -1) {
      remainder = segments.slice(versionIdx + 1).join("/");
    } else {
      remainder = segments.join("/");
    }

    // Hapus ekstensi file terakhir untuk mendapatkan public_id
    const lastDot = remainder.lastIndexOf(".");
    const publicId = lastDot !== -1 ? remainder.slice(0, lastDot) : remainder;

    return publicId ? { publicId, resourceType } : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret || cloudName.includes("your-")) {
      return NextResponse.json({ deleted: false, reason: "not_configured" }, { status: 200 });
    }

    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const url = typeof body?.url === "string" ? body.url : "";
    const extracted = extractCloudinaryPublicId(url);

    if (!extracted) {
      return NextResponse.json({ deleted: false, reason: "invalid_url" }, { status: 200 });
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = `public_id=${extracted.publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("public_id", extracted.publicId);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${extracted.resourceType}/destroy`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await res.json();
    return NextResponse.json({ deleted: result.result === "ok", result });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus media";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
