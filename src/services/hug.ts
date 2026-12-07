import { createClient } from "@/lib/supabase/client";
import { HugRequest } from "@/types/database";
import { isLocalDemoActive } from "@/lib/localDemo";

export async function sendHugRequest(coupleId: string, requesterId?: string): Promise<HugRequest> {
  const supabase = createClient();
  let userId = requesterId;
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Pengguna belum login");
    userId = user.id;
  }

  const { data, error } = await supabase
    .from("hug_requests")
    .insert({
      couple_id: coupleId,
      requester_id: userId,
      status: "pending",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as HugRequest;
}

export async function getActiveHugRequest(coupleId: string): Promise<HugRequest | null> {
  if (isLocalDemoActive()) return null;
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

