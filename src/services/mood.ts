import { createClient } from "@/lib/supabase/client";
import { MoodEntry, LoveTankEntry } from "@/types/database";

export async function getTodayMoodAndLoveTank(coupleId: string): Promise<{
  myMood: MoodEntry | null;
  partnerMood: MoodEntry | null;
  myLoveTank: LoveTankEntry | null;
  partnerLoveTank: LoveTankEntry | null;
}> {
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

