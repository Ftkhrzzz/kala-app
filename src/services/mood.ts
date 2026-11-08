import { createClient } from "@/lib/supabase/client";
import { MoodEntry, LoveTankEntry } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

export async function getTodayMoodAndLoveTank(coupleId: string): Promise<{
  myMood: MoodEntry | null;
  partnerMood: MoodEntry | null;
  myLoveTank: LoveTankEntry | null;
  partnerLoveTank: LoveTankEntry | null;
}> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me, partner: part } = getCurrentMockProfile();
    const todayStr = new Date().toISOString().split("T")[0];
    const myMood = store.moods.find((m) => m.user_id === me.id && m.created_at.startsWith(todayStr)) || null;
    const partnerMood = part ? store.moods.find((m) => m.user_id === part.id && m.created_at.startsWith(todayStr)) || null : null;
    const myLoveTank = store.tanks.find((t) => t.user_id === me.id && t.created_at.startsWith(todayStr)) || null;
    const partnerLoveTank = part ? store.tanks.find((t) => t.user_id === part.id && t.created_at.startsWith(todayStr)) || null : null;
    return { myMood, partnerMood, myLoveTank, partnerLoveTank };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { myMood: null, partnerMood: null, myLoveTank: null, partnerLoveTank: null };
  }

  // Get today's start in UTC
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.toISOString();

  // Fetch today's mood entries
  const { data: moods } = await supabase
    .from("mood_entries")
    .select("*")
    .eq("couple_id", coupleId)
    .gte("created_at", startOfDay)
    .order("created_at", { ascending: false });

  // Fetch today's love tank entries
  const { data: tanks } = await supabase
    .from("love_tank_entries")
    .select("*")
    .eq("couple_id", coupleId)
    .gte("created_at", startOfDay)
    .order("created_at", { ascending: false });

  const myMood = moods?.find((m) => m.user_id === user.id) || null;
  const partnerMood = moods?.find((m) => m.user_id !== user.id) || null;
  const myLoveTank = tanks?.find((t) => t.user_id === user.id) || null;
  const partnerLoveTank = tanks?.find((t) => t.user_id !== user.id) || null;

  return { myMood, partnerMood, myLoveTank, partnerLoveTank };
}

export async function saveMood(
  coupleId: string,
  value: number,
  note?: string
): Promise<MoodEntry> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const entry: MoodEntry = {
      id: `mood-${Date.now()}`,
      couple_id: coupleId,
      user_id: me.id,
      value,
      note: note || null,
      created_at: new Date().toISOString(),
    };
    store.moods.unshift(entry);
    saveMockStore(store);
    return entry;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("mood_entries")
    .insert({
      couple_id: coupleId,
      user_id: user.id,
      value,
      note: note || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as MoodEntry;
}

export async function saveLoveTank(
  coupleId: string,
  value: number,
  note?: string
): Promise<LoveTankEntry> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const entry: LoveTankEntry = {
      id: `tank-${Date.now()}`,
      couple_id: coupleId,
      user_id: me.id,
      value,
      note: note || null,
      created_at: new Date().toISOString(),
    };
    store.tanks.unshift(entry);
    saveMockStore(store);
    return entry;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("love_tank_entries")
    .insert({
      couple_id: coupleId,
      user_id: user.id,
      value,
      note: note || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as LoveTankEntry;
}

export async function getMoodHistory(
  coupleId: string,
  limit: number = 7
): Promise<MoodEntry[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.moods.slice(0, limit);
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("mood_entries")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data as MoodEntry[]) || [];
}

export async function getLoveTankHistory(
  coupleId: string,
  limit: number = 7
): Promise<LoveTankEntry[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.tanks.slice(0, limit);
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("love_tank_entries")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data as LoveTankEntry[]) || [];
}

