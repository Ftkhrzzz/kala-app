import { createClient } from "@/lib/supabase/client";
import { CouplePreference } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

export async function getPreferences(coupleId: string): Promise<CouplePreference[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return (store.preferences || []).filter((p) => p.couple_id === coupleId);
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("couple_preferences")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as CouplePreference[]) || [];
}

export async function addPreference(
  coupleId: string,
  type: "like" | "dislike",
  text: string,
  category: "personal" | "partner" = "personal",
  userId?: string
): Promise<CouplePreference> {
  const cleanText = text.trim();
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const targetUserId = userId || me.id;
    const pref: CouplePreference = {
      id: `pref-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      couple_id: coupleId,
      user_id: targetUserId,
      category,
      type,
      text: cleanText,
      created_at: new Date().toISOString(),
    };
    if (!store.preferences) store.preferences = [];
    store.preferences.push(pref);
    saveMockStore(store);
    return pref;
  }
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");
  const targetUserId = userId || user.id;

  const { data, error } = await supabase
    .from("couple_preferences")
    .insert({
      couple_id: coupleId,
      user_id: targetUserId,
      category,
      type,
      text: cleanText,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as CouplePreference;
}

export async function deletePreference(preferenceId: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    store.preferences = (store.preferences || []).filter((p) => p.id !== preferenceId);
    saveMockStore(store);
    return;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from("couple_preferences")
    .delete()
    .eq("id", preferenceId);
  if (error) throw new Error(error.message);
}

// ==========================================
// NOTEPAD PRIBADI TENTANG PASANGAN
// ==========================================

export async function getPartnerNote(coupleId: string, userId?: string): Promise<string> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const targetUserId = userId || me.id;
    return store.partnerNotes?.[targetUserId] || "";
  }
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");
  const targetUserId = userId || user.id;

  const { data, error } = await supabase
    .from("partner_notes")
    .select("content")
    .eq("couple_id", coupleId)
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.content || "";
}

export async function savePartnerNote(coupleId: string, content: string, userId?: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const targetUserId = userId || me.id;
    if (!store.partnerNotes) store.partnerNotes = {};
    store.partnerNotes[targetUserId] = content;
    saveMockStore(store);
    return;
  }
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");
  const targetUserId = userId || user.id;

  const { error } = await supabase
    .from("partner_notes")
    .upsert(
      {
        couple_id: coupleId,
        user_id: targetUserId,
        content,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "couple_id,user_id" }
    );

  if (error) throw new Error(error.message);
}

