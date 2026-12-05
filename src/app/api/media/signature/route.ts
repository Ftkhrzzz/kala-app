import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret || cloudName.includes("your-")) {
      return NextResponse.json({ configured: false }, { status: 200 });
    }

    // Pastikan hanya pengguna yang sudah login yang bisa meminta signature upload
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const rawFolder = typeof body?.folder === "string" ? body.folder : "kala/misc";
    // Sanitasi nama folder agar aman (hanya huruf, angka, garis miring, underscore, strip)
    const folder = rawFolder.replace(/[^a-zA-Z0-9/_-]/g, "");
    const timestamp = Math.round(Date.now() / 1000);

    // Cloudinary signature: parameter diurutkan alfabetis + API Secret
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      configured: true,
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat signature upload";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
