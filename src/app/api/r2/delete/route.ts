import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isR2Configured,
  isR2Path,
  stripR2Prefix,
  deleteObjectsFromR2,
} from "@/lib/r2";

export async function POST(request: Request) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json({ deleted: 0 }, { status: 200 });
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
      return NextResponse.json({ deleted: 0 });
    }

    const { data: couples } = await supabase
      .from("couples")
      .select("id")
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`);

    const allowedPrefixes = (couples || []).map((c) => `hidden/${c.id}/`);
    const keysToDelete = paths
      .filter((p) => isR2Path(p))
      .map((p) => stripR2Prefix(p))
      .filter((key) => allowedPrefixes.some((prefix) => key.startsWith(prefix)));

    await deleteObjectsFromR2(keysToDelete);
    return NextResponse.json({ deleted: keysToDelete.length });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus file R2";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
