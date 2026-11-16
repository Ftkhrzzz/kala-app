import { createClient } from "@/lib/supabase/client";
import { TimeCapsule, BucketListItem } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

export async function getTimeCapsules(coupleId: string): Promise<TimeCapsule[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.timeCapsules;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const item: TimeCapsule = {
      id: `tc-${Date.now()}`,
      couple_id: coupleId,
      creator_id: me.id,
      title: title.trim(),
      content: content.trim(),
      reveal_date: revealDate,
      is_revealed: false,
      created_at: new Date().toISOString(),
    };
    store.timeCapsules.push(item);
    saveMockStore(store);
    return item;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const item = store.timeCapsules.find((tc) => tc.id === id);
    if (item) {
      item.is_revealed = true;
      saveMockStore(store);
    }
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("time_capsules")
    .update({ is_revealed: true })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteTimeCapsule(id: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    store.timeCapsules = store.timeCapsules.filter((tc) => tc.id !== id);
    saveMockStore(store);
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("time_capsules")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function getBucketList(coupleId: string): Promise<BucketListItem[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.bucketList;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const item: BucketListItem = {
      id: `bl-${Date.now()}`,
      couple_id: coupleId,
      creator_id: me.id,
      item_text: itemText.trim(),
      is_completed: false,
      completed_by_id: null,
      completed_at: null,
      created_at: new Date().toISOString(),
    };
    store.bucketList.unshift(item);
    saveMockStore(store);
    return item;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const item = store.bucketList.find((b) => b.id === id);
    if (item) {
      item.is_completed = isCompleted;
      item.completed_by_id = isCompleted ? me.id : null;
      item.completed_at = isCompleted ? new Date().toISOString() : null;
      saveMockStore(store);
    }
    return;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    store.bucketList = store.bucketList.filter((b) => b.id !== id);
    saveMockStore(store);
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("bucket_list_items")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

