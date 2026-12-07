import { NextResponse } from "next/server";
import { setVapidDetails, sendNotification } from "web-push";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:hello@kala.app";

    if (!publicKey || !privateKey || publicKey.includes("your-")) {
      return NextResponse.json({ sent: 0, reason: "not_configured" }, { status: 200 });
    }

    setVapidDetails(subject, publicKey, privateKey);

    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const reqBody = await request.json().catch(() => ({}));
    const title = typeof reqBody?.title === "string" ? reqBody.title : "Kala";
    const body = typeof reqBody?.body === "string" ? reqBody.body : "";
    const url = typeof reqBody?.url === "string" ? reqBody.url : "/";
    const tag = typeof reqBody?.tag === "string" ? reqBody.tag : "kala-notif";
    const selfTest = Boolean(reqBody?.selfTest);

    let targetUserId = user.id;
    let senderDisplayName = "Pasanganmu";

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("partner_id, username")
      .eq("id", user.id)
      .maybeSingle();

    const senderFirstName = profileRow?.username?.trim().split(/\s+/)[0];
    if (senderFirstName) {
      senderDisplayName = senderFirstName;
    }

    if (!selfTest) {
      if (!profileRow?.partner_id) {
        return NextResponse.json({ sent: 0, reason: "no_partner" }, { status: 200 });
      }
      targetUserId = profileRow.partner_id;

      const { data: coupleRow } = await supabase
        .from("couples")
        .select("user1_id, user2_id, user1_nickname_for_user2, user2_nickname_for_user1")
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .limit(1)
        .maybeSingle();

      if (coupleRow) {
        const nicknameForSender =
          coupleRow.user1_id === user.id
            ? coupleRow.user2_nickname_for_user1
            : coupleRow.user1_nickname_for_user2;
        if (nicknameForSender?.trim()) {
          senderDisplayName = nicknameForSender.trim();
        }
      }
    }

    const { data: subs, error: subsError } = await supabase
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .eq("user_id", targetUserId);

    if (subsError || !subs || subs.length === 0) {
      return NextResponse.json({ sent: 0, total: 0 }, { status: 200 });
    }

    const resolvedTitle = title.split("{sender}").join(senderDisplayName);
    const resolvedBody = body.split("{sender}").join(senderDisplayName);

    const payload = JSON.stringify({
      title: resolvedTitle,
      body: resolvedBody,
      url,
      tag,
      icon: "/icons/icon-192x192.png",
    });

    const results = await Promise.allSettled(
      subs.map((sub) =>
        sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload
        )
      )
    );

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    return NextResponse.json({ sent: successCount, total: subs.length });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mengirim notifikasi push";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
