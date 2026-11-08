import { createClient } from "@/lib/supabase/client";
import { HugRequest } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

export async function sendHugRequest(coupleId: string): Promise<HugRequest> {
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const newHug: HugRequest = {
      id: `hug-${Date.now()}`,
      couple_id: coupleId,
      requester_id: me.id,
      status: "pending",
      requested_at: new Date().toISOString(),
      acknowledged_at: null,
      completed_at: null,
    };
    store.hugs.unshift(newHug);
    saveMockStore(store);
    return newHug;
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("hug_requests")
    .insert({
      couple_id: coupleId,
      requester_id: user.id,
      status: "pending",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as HugRequest;
}

export async function getActiveHugRequest(coupleId: string): Promise<HugRequest | null> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.hugs.find((h) => h.status === "pending" || h.status === "acknowledged") || null;
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("hug_requests")
    .select("*")
    .eq("couple_id", coupleId)
    .in("status", ["pending", "acknowledged"])
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as HugRequest | null;
}

export async function acknowledgeHugRequest(requestId: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    const item = store.hugs.find((h) => h.id === requestId);
    if (item) {
      item.status = "acknowledged";
      item.acknowledged_at = new Date().toISOString();
      saveMockStore(store);
    }
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("hug_requests")
    .update({
      status: "acknowledged",
      acknowledged_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (error) throw new Error(error.message);
}

export async function completeHugRequest(requestId: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    const item = store.hugs.find((h) => h.id === requestId);
    if (item) {
      item.status = "completed";
      item.completed_at = new Date().toISOString();
      saveMockStore(store);
    }
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("hug_requests")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (error) throw new Error(error.message);
}

