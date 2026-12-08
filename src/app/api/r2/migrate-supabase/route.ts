import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { APP_CONFIG } from "@/lib/constants";
import {
  isR2Configured,
  isR2Path,
  toR2Path,
  uploadBufferToR2,
} from "@/lib/r2";

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        { error: "Cloudflare R2 belum dikonfigurasi di Environment Variables." },
        { status: 400 }
      );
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

    const { data: items, error: itemsErr } = await supabase
      .from("vault_items")
      .select("id, file_path, file_type")
      .eq("couple_id", coupleId)
      .eq("is_hidden", true);

    if (itemsErr) {
      return NextResponse.json({ error: itemsErr.message }, { status: 500 });
    }

    const legacyItems = (items || []).filter(
      (item) =>
        item.file_path &&
        !isR2Path(item.file_path) &&
        !item.file_path.startsWith("http")
    );

    if (legacyItems.length === 0) {
      return NextResponse.json({ migrated: 0, failed: 0, total: 0 });
    }

    let migrated = 0;
    let failed = 0;
    const migratedSupabasePaths: string[] = [];

    for (const item of legacyItems) {
      try {
        const { data: blob, error: dlErr } = await supabase.storage
          .from(APP_CONFIG.storage.hiddenVaultBucket)
          .download(item.file_path);

        if (dlErr || !blob) {
          failed++;
          continue;
        }

        const buffer = Buffer.from(await blob.arrayBuffer());
        const r2Key = item.file_path.startsWith("hidden/")
          ? item.file_path
          : `hidden/${item.file_path}`;
        const fallbackContentType =
          item.file_type === "video" ? "video/mp4" : "image/jpeg";
        const contentType = blob.type || fallbackContentType;

        await uploadBufferToR2(r2Key, buffer, contentType);

        const { error: updateErr } = await supabase
          .from("vault_items")
          .update({ file_path: toR2Path(r2Key) })
          .eq("id", item.id);

        if (updateErr) {
          failed++;
          continue;
        }

        migratedSupabasePaths.push(item.file_path);
        migrated++;
      } catch {
        failed++;
      }
    }

    if (migratedSupabasePaths.length > 0) {
      await supabase.storage
        .from(APP_CONFIG.storage.hiddenVaultBucket)
        .remove(migratedSupabasePaths);
    }

    return NextResponse.json({
      migrated,
      failed,
      total: legacyItems.length,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memindahkan file ke R2";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
