import { createClient } from "@/lib/supabase/client";
import { TimeCapsule, BucketListItem } from "@/types/database";
import { isLocalDemoActive, LOCAL_DEMO_BUCKET_ITEMS } from "@/lib/localDemo";

export async function getTimeCapsules(coupleId: string): Promise<TimeCapsule[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("time_capsules")
    .select("*")
    .eq("couple_id", coupleId)
    .order("reveal_date", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as TimeCapsule[]) || [];
}

export async function createTimeCapsule(
  coupleId: string,
  title: string,
  content: string,
  revealDate: string
): Promise<TimeCapsule> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("time_capsules")
    .insert({
      couple_id: coupleId,
      creator_id: user.id,
      title: title.trim(),
      content: content.trim(),
      reveal_date: revealDate,
      is_revealed: false,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as TimeCapsule;
}

export async function revealTimeCapsule(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("time_capsules")
    .update({ is_revealed: true })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteTimeCapsule(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("time_capsules")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function getBucketList(coupleId: string): Promise<BucketListItem[]> {
  if (isLocalDemoActive()) return LOCAL_DEMO_BUCKET_ITEMS;
  const supabase = createClient();
  const { data, error } = await supabase
    .from("bucket_list_items")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as BucketListItem[]) || [];
}

export async function addBucketItem(
  coupleId: string,
  itemText: string
): Promise<BucketListItem> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("bucket_list_items")
    .insert({
      couple_id: coupleId,
      creator_id: user.id,
      item_text: itemText.trim(),
      is_completed: false,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as BucketListItem;
}

export async function toggleBucketItem(
  id: string,
  isCompleted: boolean
): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const updateData: Record<string, string | boolean | null> = {
    is_completed: isCompleted,
    completed_by_id: isCompleted && user ? user.id : null,
    completed_at: isCompleted ? new Date().toISOString() : null,
  };

  const { error } = await supabase
    .from("bucket_list_items")
    .update(updateData)
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteBucketItem(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("bucket_list_items")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

