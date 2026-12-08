import { createClient } from "@/lib/supabase/client";
import { CoolDownSession, ReconciliationLog, StructuredCoolDownData } from "@/types/database";

export function parseCoolDownData(notes: string | null): StructuredCoolDownData {
  if (!notes) {
    return { perspectives: {}, acknowledgments: {}, solutions: {}, compromises: {}, signatures: {} };
  }
  try {
    const parsed = JSON.parse(notes);
    if (parsed && typeof parsed === "object") {
      return {
        perspectives: parsed.perspectives || {},
        acknowledgments: parsed.acknowledgments || {},
        solutions: parsed.solutions || {},
        compromises: parsed.compromises || {},
        signatures: parsed.signatures || {},
      };
    }
  } catch {
    // legacy fallback
  }
  return { perspectives: {}, acknowledgments: {}, solutions: {}, compromises: {}, signatures: {} };
}

export async function getActiveSession(coupleId: string): Promise<CoolDownSession | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("cool_down_sessions")
    .select("*")
    .eq("couple_id", coupleId)
    .eq("status", "active")
    .order("start_time", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as CoolDownSession | null;
}

export async function startCoolDownSession(
  coupleId: string,
  initialIssue?: string
): Promise<CoolDownSession> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  const { data, error } = await supabase
    .from("cool_down_sessions")
    .insert({
      couple_id: coupleId,
      started_by_id: user.id,
      status: "active",
      initial_issue: initialIssue || null,
      shared_notes: "",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Update active session on couple
  await supabase
    .from("couples")
    .update({ active_cooldown_session_id: data.id })
    .eq("id", coupleId);

  return data as CoolDownSession;
}

export async function updateSharedNotes(
  sessionId: string,
  notes: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("cool_down_sessions")
    .update({ shared_notes: notes })
    .eq("id", sessionId);

  if (error) throw new Error(error.message);
}

export async function updateStructuredData(
  sessionId: string,
  data: StructuredCoolDownData
): Promise<void> {
  const serialized = JSON.stringify(data);
  await updateSharedNotes(sessionId, serialized);
}

export async function updateStructuredDataPatch(
  sessionId: string,
  patcher: (current: StructuredCoolDownData) => StructuredCoolDownData
): Promise<StructuredCoolDownData> {
  const supabase = createClient();
  const { data: row, error: fetchError } = await supabase
    .from("cool_down_sessions")
    .select("shared_notes")
    .eq("id", sessionId)
    .single();

  if (fetchError) throw new Error(fetchError.message);

  const latest = parseCoolDownData((row?.shared_notes as string | null) ?? null);
  const merged = patcher(latest);
  await updateSharedNotes(sessionId, JSON.stringify(merged));
  return merged;
}

export async function cancelCoolDownSession(sessionId: string, coupleId: string): Promise<void> {
  const supabase = createClient();
  await supabase
    .from("cool_down_sessions")
    .update({ status: "cancelled", end_time: new Date().toISOString() })
    .eq("id", sessionId);
  await supabase
    .from("couples")
    .update({ active_cooldown_session_id: null })
    .eq("id", coupleId);
}

export async function resolveCoolDownSession(
  sessionId: string,
  coupleId: string,
  agreementText: string
): Promise<ReconciliationLog> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");

  // 1. Create reconciliation log
  const { data: log, error: logError } = await supabase
    .from("reconciliation_logs")
    .insert({
      session_id: sessionId,
      couple_id: coupleId,
      agreement_text: agreementText.trim(),
      resolved_by_id: user.id,
    })
    .select()
    .single();

  if (logError) throw new Error(logError.message);

  // 2. Mark session resolved
  await supabase
    .from("cool_down_sessions")
    .update({
      status: "resolved",
      end_time: new Date().toISOString(),
    })
    .eq("id", sessionId);

  // 3. Clear couple active session
  await supabase
    .from("couples")
    .update({ active_cooldown_session_id: null })
    .eq("id", coupleId);

  return log as ReconciliationLog;
}

export async function getReconciliationLogs(coupleId: string): Promise<ReconciliationLog[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("reconciliation_logs")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ReconciliationLog[]) || [];
}

export async function requestDeleteReconciliationLog(
  logId: string,
  userId: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("reconciliation_logs")
    .update({
      delete_requested_by: userId,
      delete_requested_at: new Date().toISOString(),
    })
    .eq("id", logId);

  if (error) throw new Error(error.message);
}

export async function cancelDeleteReconciliationLog(logId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("reconciliation_logs")
    .update({
      delete_requested_by: null,
      delete_requested_at: null,
    })
    .eq("id", logId);

  if (error) throw new Error(error.message);
}

export async function confirmDeleteReconciliationLog(
  logId: string,
  currentUserId: string
): Promise<void> {
  const supabase = createClient();
  const { data: row, error: fetchError } = await supabase
    .from("reconciliation_logs")
    .select("delete_requested_by")
    .eq("id", logId)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!row?.delete_requested_by || row.delete_requested_by === currentUserId) {
    throw new Error("Penghapusan arsip memerlukan persetujuan kedua pihak.");
  }

  const { error } = await supabase
    .from("reconciliation_logs")
    .delete()
    .eq("id", logId);

  if (error) throw new Error(error.message);
}

