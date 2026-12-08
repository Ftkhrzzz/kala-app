import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isR2Configured,
  isR2Path,
  stripR2Prefix,
  createR2PresignedGetUrl,
} from "@/lib/r2";

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json({ configured: false, urls: {} }, { status: 200 });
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
    const paths: string[] = Array.isArray(body?.paths)
      ? body.paths.filter((p: unknown): p is string => typeof p === "string")
      : [];

    if (paths.length === 0) {
      return NextResponse.json({ configured: true, urls: {} });
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("partner_id")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileRow?.partner_id) {
      return NextResponse.json({ configured: true, urls: {} });
    }

    const { data: coupleRow } = await supabase
      .from("couples")
      .select("id")
      .or(
        `and(user1_id.eq.${user.id},user2_id.eq.${profileRow.partner_id}),and(user1_id.eq.${profileRow.partner_id},user2_id.eq.${user.id})`
      )
      .maybeSingle();

    if (!coupleRow?.id) {
      return NextResponse.json({ configured: true, urls: {} });
    }

    const allowedPrefix = `hidden/${coupleRow.id}/`;
    const urls: Record<string, string> = {};

    await Promise.all(
      paths.map(async (rawPath) => {
        if (!isR2Path(rawPath)) return;
        const key = stripR2Prefix(rawPath);
        if (!key.startsWith(allowedPrefix)) return;
        try {
          urls[rawPath] = await createR2PresignedGetUrl(key, 3600);
        } catch {
          // skip individual failure
        }
      })
    );

    return NextResponse.json({ configured: true, urls });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat URL lihat R2";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
