import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isR2Configured,
  createR2PresignedPutUrl,
  toR2Path,
} from "@/lib/r2";

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json({ configured: false }, { status: 200 });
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
    const coupleId = typeof body?.coupleId === "string" ? body.coupleId.trim() : "";
    const fileExt =
      typeof body?.fileExt === "string"
        ? body.fileExt.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10) || "bin"
        : "bin";
    const contentType =
      typeof body?.contentType === "string" && body.contentType.trim()
        ? body.contentType.trim()
        : "application/octet-stream";

    if (!coupleId) {
      return NextResponse.json({ error: "coupleId diperlukan" }, { status: 400 });
    }

    const { data: coupleRow } = await supabase
      .from("couples")
      .select("id")
      .eq("id", coupleId)
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .maybeSingle();

    if (!coupleRow) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const key = `hidden/${coupleId}/${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 8)}.${fileExt}`;
    const uploadUrl = await createR2PresignedPutUrl(key, contentType, 300);

    return NextResponse.json({
      configured: true,
      key,
      storedPath: toR2Path(key),
      uploadUrl,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat URL upload R2";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
