import { createClient } from "@/lib/supabase/client";
import { DateWheelOption } from "@/types/database";
import { isLocalDemoActive, LOCAL_DEMO_WHEEL_OPTIONS } from "@/lib/localDemo";

export async function getDateWheelOptions(coupleId: string): Promise<DateWheelOption[]> {
  if (isLocalDemoActive()) return LOCAL_DEMO_WHEEL_OPTIONS;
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
  const supabase = createClient();
  const { error } = await supabase
    .from("date_wheel_options")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteDateWheelOption(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("date_wheel_options")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
}

