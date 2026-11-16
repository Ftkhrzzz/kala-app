import { createClient } from "@/lib/supabase/client";
import { MoodEntry, LoveTankEntry, PartnerThread } from "@/types/database";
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

function notifyThreadUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("kala_thread_updated"));
  }
}

export async function getTodayPartnerThread(
  coupleId: string
): Promise<PartnerThread | null> {
  if (isMockMode()) {
    const store = getMockStore();
    const threads = store.threads || [];
    const todayStr = new Date().toISOString().split("T")[0];
    const todayThread = threads.find(
      (t) => t.couple_id === coupleId && t.created_at.startsWith(todayStr)
    );
    return todayThread || null;
  }

  const supabase = createClient();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data, error } = await supabase
    .from("partner_threads")
    .select("*")
    .eq("couple_id", coupleId)
    .gte("created_at", today.toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error fetching partner thread:", error);
    return null;
  }
  return (data as PartnerThread) || null;
}

export async function createPartnerThread(
  coupleId: string,
  replyText: string
): Promise<PartnerThread> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me, partner } = getCurrentMockProfile();
    if (!partner) throw new Error("Pasangan belum terhubung");
    const thread: PartnerThread = {
      id: `thread-${Date.now()}`,
      couple_id: coupleId,
      initiator_id: me.id,
      receiver_id: partner.id,
      reply_text: replyText.trim(),
      reaction: null,
      status: "open",
      boost_amount: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.threads = [thread, ...(store.threads || [])];
    saveMockStore(store);
    notifyThreadUpdated();
    return thread;
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data: coupleData } = await supabase
    .from("couples")
    .select("user1_id, user2_id")
    .eq("id", coupleId)
    .single();

  if (!coupleData) throw new Error("Data pasangan tidak ditemukan");
  const partnerId =
    coupleData.user1_id === user.id ? coupleData.user2_id : coupleData.user1_id;

  const { data, error } = await supabase
    .from("partner_threads")
    .insert({
      couple_id: coupleId,
      initiator_id: user.id,
      receiver_id: partnerId,
      reply_text: replyText.trim(),
      status: "open",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyThreadUpdated();
  return data as PartnerThread;
}

export async function reactToPartnerThread(
  threadId: string,
  reaction: string | null,
  reactionText?: string | null
): Promise<PartnerThread> {
  const newStatus = reaction === "🙅" ? "passed" : "in_progress";

  if (isMockMode()) {
    const store = getMockStore();
    const thread = (store.threads || []).find((t) => t.id === threadId);
    if (!thread) throw new Error("Thread tidak ditemukan");
    thread.reaction = reaction || null;
    thread.reaction_text = reactionText?.trim() || null;
    thread.status = newStatus;
    thread.updated_at = new Date().toISOString();
    saveMockStore(store);
    notifyThreadUpdated();
    return thread;
  }

  const supabase = createClient();
  const updatePayload: Record<string, unknown> = {
    reaction: reaction || null,
    reaction_text: reactionText?.trim() || null,
    status: newStatus,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("partner_threads")
    .update(updatePayload)
    .eq("id", threadId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  notifyThreadUpdated();
  return data as PartnerThread;
}

export async function completePartnerThread(
  threadId: string,
  boostAmount: number
): Promise<{ thread: PartnerThread; newTankValue: number }> {
  if (isMockMode()) {
    const store = getMockStore();
    const thread = (store.threads || []).find((t) => t.id === threadId);
    if (!thread) throw new Error("Thread tidak ditemukan");

    thread.status = "completed";
    thread.boost_amount = boostAmount;
    thread.updated_at = new Date().toISOString();

    const todayStr = new Date().toISOString().split("T")[0];
    let receiverTank = store.tanks.find(
      (t) => t.user_id === thread.receiver_id && t.created_at.startsWith(todayStr)
    );

    let newTankValue = 0;
    if (receiverTank) {
      newTankValue = Math.min(100, receiverTank.value + boostAmount);
      receiverTank.value = newTankValue;
    } else {
      newTankValue = Math.min(100, 50 + boostAmount);
      receiverTank = {
        id: `tank-${Date.now()}`,
        couple_id: thread.couple_id,
        user_id: thread.receiver_id,
        value: newTankValue,
        note: null,
        created_at: new Date().toISOString(),
      };
      store.tanks.unshift(receiverTank);
    }

    saveMockStore(store);
    notifyThreadUpdated();
    return { thread, newTankValue };
  }

  const supabase = createClient();
  const { data: updatedThread, error: threadErr } = await supabase
    .from("partner_threads")
    .update({
      status: "completed",
      boost_amount: boostAmount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", threadId)
    .select()
    .single();

  if (threadErr) throw new Error(threadErr.message);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data: existingTank } = await supabase
    .from("love_tank_entries")
    .select("*")
    .eq("couple_id", updatedThread.couple_id)
    .eq("user_id", updatedThread.receiver_id)
    .gte("created_at", today.toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let newTankValue = 0;
  if (existingTank) {
    newTankValue = Math.min(100, existingTank.value + boostAmount);
    await supabase
      .from("love_tank_entries")
      .update({ value: newTankValue })
      .eq("id", existingTank.id);
  } else {
    newTankValue = Math.min(100, 50 + boostAmount);
    await supabase.from("love_tank_entries").insert({
      couple_id: updatedThread.couple_id,
      user_id: updatedThread.receiver_id,
      value: newTankValue,
    });
  }

  notifyThreadUpdated();
  return { thread: updatedThread as PartnerThread, newTankValue };
}

