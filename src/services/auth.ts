import { createClient } from "@/lib/supabase/client";
import { Profile, Couple } from "@/types/database";
import { hashString } from "@/lib/utils";
import { isMockMode, MOCK_USER, MOCK_PARTNER, MOCK_COUPLE, getCurrentMockProfile, setMockPaired, getActiveMockRole } from "@/lib/mockData";
import { uploadPublicMedia } from "@/lib/cloudinary";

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

  // Fetch couple record
  const { data: rawCouple } = await supabase
    .from("couples")
    .select("*")
    .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
    .maybeSingle();

  return {
    profile,
    partner,
    couple: (rawCouple as Couple | null) ?? null,
  };
}

export async function updateProfile(data: { username?: string; avatar_url?: string }): Promise<Profile> {
  if (isMockMode()) {
    const role = getActiveMockRole();
    const storageKey = role === "partner" ? "kala_mock_partner_profile" : "kala_mock_user_profile";
    const { profile: me } = getCurrentMockProfile();
    if (data.username !== undefined) me.username = data.username.trim();
    if (data.avatar_url !== undefined) me.avatar_url = data.avatar_url;
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, JSON.stringify(me));
    }
    return me;
  }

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
  if (isMockMode()) {
    const { profile: me, couple } = getCurrentMockProfile();
    if (couple) {
      const cleanNick = nickname.trim() || null;
      if (me.id === couple.user1_id) {
        couple.user1_nickname_for_user2 = cleanNick;
      } else {
        couple.user2_nickname_for_user1 = cleanNick;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("kala_mock_couple_profile", JSON.stringify(couple));
      }
    }
    return;
  }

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
  if (isMockMode()) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = reader.result as string;
          await updateProfile({ avatar_url: dataUrl });
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Gagal membaca file foto"));
      reader.readAsDataURL(file);
    });
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const fileExt = file.name.split(".").pop();
  const filePath = `avatars/${user.id}-${Date.now()}.${fileExt}`;
  const publicUrl = await uploadPublicMedia(file, "kala/avatars", filePath);

  await updateProfile({ avatar_url: publicUrl });
  return publicUrl;
}

export async function pairWithInviteCode(inviteCode: string): Promise<string> {
  if (isMockMode()) {
    const cleanCode = inviteCode.trim().toUpperCase();
    if (cleanCode.length < 3) {
      throw new Error("Format kode undangan tidak valid.");
    }
    setMockPaired(true);
    return MOCK_COUPLE.id;
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("pair_with_partner", {
    target_invite_code: inviteCode.trim().toUpperCase(),
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as string;
}

export async function unlinkPartner(): Promise<void> {
  if (isMockMode()) {
    setMockPaired(false);
    return;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  await supabase.from("profiles").update({ partner_id: null }).eq("id", user.id);
}

export async function updateSecurityCredentials(
  passcode: string,
  textKey?: string
): Promise<void> {
  if (isMockMode()) {
    MOCK_USER.passcode_hash = await hashString(passcode);
    if (textKey) {
      MOCK_USER.text_key_hash = await hashString(textKey);
    }
    return;
  }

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
