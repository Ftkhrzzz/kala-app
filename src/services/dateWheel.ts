import { createClient } from "@/lib/supabase/client";
import { DateWheelOption } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore } from "@/lib/mockData";

export async function getDateWheelOptions(coupleId: string): Promise<DateWheelOption[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return store.dateWheelOptions;
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("date_wheel_options")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as DateWheelOption[]) || [];
}

export async function addDateWheelOption(
  coupleId: string,
  optionText: string
): Promise<DateWheelOption> {
  if (isMockMode()) {
    const store = getMockStore();
    const opt: DateWheelOption = {
      id: `dw-${Date.now()}`,
      couple_id: coupleId,
      option_text: optionText.trim(),
      is_active: true,
      created_at: new Date().toISOString(),
    };
    store.dateWheelOptions.push(opt);
    saveMockStore(store);
    return opt;
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("date_wheel_options")
    .insert({
      couple_id: coupleId,
      option_text: optionText.trim(),
      is_active: true,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DateWheelOption;
}

export async function toggleDateWheelOption(
  id: string,
  isActive: boolean
): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    const opt = store.dateWheelOptions.find((o) => o.id === id);
    if (opt) {
      opt.is_active = isActive;
      saveMockStore(store);
    }
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("date_wheel_options")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteDateWheelOption(id: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    store.dateWheelOptions = store.dateWheelOptions.filter((o) => o.id !== id);
    saveMockStore(store);
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("date_wheel_options")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

