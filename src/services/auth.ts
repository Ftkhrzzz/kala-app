import { createClient } from "@/lib/supabase/client";
import { Profile, Couple } from "@/types/database";
import { hashString } from "@/lib/utils";
import { isMockMode, MOCK_USER, MOCK_PARTNER, MOCK_COUPLE, getCurrentMockProfile, setMockPaired } from "@/lib/mockData";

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
  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const profile = rawProfile as Profile | null;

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
    const { profile: me } = getCurrentMockProfile();
    if (data.username) me.username = data.username.trim();
    if (data.avatar_url !== undefined) me.avatar_url = data.avatar_url;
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

  if (error) throw new Error(error.message);
  return updated as Profile;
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
