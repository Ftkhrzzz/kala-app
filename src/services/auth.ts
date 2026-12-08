import { createClient } from "@/lib/supabase/client";
import { Profile, Couple } from "@/types/database";
import { hashString } from "@/lib/utils";
import { uploadPublicMedia, isCloudinaryUrl, deleteFromCloudinary } from "@/lib/cloudinary";
import { clearAppCache } from "@/lib/appCache";

export async function getCurrentUserProfile(): Promise<{
  profile: Profile | null;
  partner: Profile | null;
  couple: Couple | null;
}> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { profile: null, partner: null, couple: null };
  }

  // Fetch user profile — cast explicitly to avoid Supabase inferred-never narrowing
  const { data: rawProfile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Failed to fetch profile:", profileError.message);
    return { profile: null, partner: null, couple: null };
  }

  let profile = rawProfile as Profile | null;

  // Fallback: jika baris profil belum sempat terbuat oleh trigger, buat otomatis
  if (!profile) {
    const rawName =
      (user.user_metadata?.username as string | undefined) ||
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split("@")[0] ||
      "Pengguna";
    const suffix = user.id.replace(/-/g, "").slice(0, 4).toLowerCase();
    const inviteCode = `${user.id.replace(/-/g, "").slice(0, 8)}`.toUpperCase();
    const avatarUrl =
      (user.user_metadata?.avatar_url as string | undefined) ||
      (user.user_metadata?.picture as string | undefined) ||
      null;

    const { data: created, error: createErr } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        username: rawName.trim() || `pengguna_${suffix}`,
        invite_code: inviteCode,
        avatar_url: avatarUrl,
      })
      .select()
      .maybeSingle();

    if (createErr) {
      // Coba lagi dengan akhiran unik jika username bentrok
      const { data: retryCreated } = await supabase
        .from("profiles")
        .insert({
          id: user.id,
          username: `${rawName.trim() || "pengguna"}_${suffix}`,
          invite_code: inviteCode,
          avatar_url: avatarUrl,
        })
        .select()
        .maybeSingle();
      profile = (retryCreated as Profile | null) ?? null;
    } else {
      profile = (created as Profile | null) ?? null;
    }
  }

  if (!profile) {
    return { profile: null, partner: null, couple: null };
  }

  // Fetch partner profile if partner_id is set
  let partner: Profile | null = null;
  if (profile.partner_id) {
    const { data: rawPartner } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", profile.partner_id)
      .single();
    partner = (rawPartner as Profile | null) ?? null;
  }

  // Fetch couple record only when actively paired
  let couple: Couple | null = null;
  if (profile.partner_id) {
    const { data: rawCouple } = await supabase
      .from("couples")
      .select("*")
      .or(
        `and(user1_id.eq.${user.id},user2_id.eq.${profile.partner_id}),and(user1_id.eq.${profile.partner_id},user2_id.eq.${user.id})`
      )
      .maybeSingle();
    couple = (rawCouple as Couple | null) ?? null;
  }

  return {
    profile,
    partner,
    couple,
  };
}

export async function updateProfile(data: { username?: string; avatar_url?: string }): Promise<Profile> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: updated, error } = await supabase
    .from("profiles")
    .update(data)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Nama profil ini sudah digunakan. Coba nama lain ya.");
    }
    throw new Error(error.message);
  }
  return updated as Profile;
}

export async function updatePartnerNickname(nickname: string): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
    .single();

  if (!couple) throw new Error("Anda belum terhubung dengan pasangan.");

  const isUser1 = couple.user1_id === user.id;
  const updateData = isUser1
    ? { user1_nickname_for_user2: nickname.trim() || null }
    : { user2_nickname_for_user1: nickname.trim() || null };

  const { error } = await supabase
    .from("couples")
    .update(updateData)
    .eq("id", couple.id);

  if (error) throw new Error(error.message);
}

export async function uploadAvatarFile(file: File): Promise<string> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  const oldAvatarUrl = existingProfile?.avatar_url;

  const fileExt = file.name.split(".").pop();
  const filePath = `avatars/${user.id}-${Date.now()}.${fileExt}`;
  const publicUrl = await uploadPublicMedia(file, "kala/avatars", filePath);

  await updateProfile({ avatar_url: publicUrl });
  if (oldAvatarUrl && oldAvatarUrl !== publicUrl && isCloudinaryUrl(oldAvatarUrl)) {
    void deleteFromCloudinary(oldAvatarUrl);
  }
  return publicUrl;
}

export async function removeAvatarFile(): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  const oldAvatarUrl = existingProfile?.avatar_url;

  await updateProfile({ avatar_url: "" });
  if (oldAvatarUrl && isCloudinaryUrl(oldAvatarUrl)) {
    await deleteFromCloudinary(oldAvatarUrl);
  }
}

export async function pairWithInviteCode(inviteCode: string): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("pair_with_partner", {
    target_invite_code: inviteCode.trim().toUpperCase(),
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as string;
}

export async function requestUnlinkPartner(coupleId: string, userId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couples")
    .update({
      unlink_requested_by: userId,
      unlink_requested_at: new Date().toISOString(),
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
}

export async function cancelUnlinkPartner(coupleId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couples")
    .update({
      unlink_requested_by: null,
      unlink_requested_at: null,
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
}

export async function confirmUnlinkPartner(): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc("confirm_unlink_partner");

  if (error) throw new Error(error.message);
  clearAppCache();
}

export async function updateSecurityCredentials(
  passcode: string,
  textKey?: string
): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const passcode_hash = await hashString(passcode);
  const text_key_hash = textKey ? await hashString(textKey) : undefined;

  // Use a loose record to avoid Supabase type narrowing issues with `.update()`
  const updateData: Record<string, string> = { passcode_hash };
  if (text_key_hash) updateData.text_key_hash = text_key_hash;

  const { error } = await supabase
    .from("profiles")
    .update(updateData)
    .eq("id", user.id);

  if (error) throw new Error(error.message);
}

export async function verifyPasscode(passcode: string, expectedHash: string): Promise<boolean> {
  const hash = await hashString(passcode);
  return hash === expectedHash;
}

export async function verifyTextKey(textKey: string, expectedHash: string): Promise<boolean> {
  const hash = await hashString(textKey);
  return hash === expectedHash;
}
