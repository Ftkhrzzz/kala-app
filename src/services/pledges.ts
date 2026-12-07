import { createClient } from "@/lib/supabase/client";
import { CouplePledge, PledgeInvoice } from "@/types/database";
import { isLocalDemoActive, LOCAL_DEMO_PLEDGES } from "@/lib/localDemo";

export async function getPledges(coupleId: string): Promise<CouplePledge[]> {
  if (isLocalDemoActive()) return LOCAL_DEMO_PLEDGES;
  const supabase = createClient();
  const { data, error } = await supabase
    .from("couple_pledges")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as CouplePledge[]) || [];
}

export async function addPledge(
  coupleId: string,
  pledgeText: string,
  penaltyDescription: string,
  penaltyAmount?: number
): Promise<CouplePledge> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Pengguna belum login");
  const { data, error } = await supabase
    .from("couple_pledges")
    .insert({
      couple_id: coupleId,
      created_by_id: user.id,
      pledge_text: pledgeText.trim(),
      penalty_description: penaltyDescription.trim(),
      penalty_amount: penaltyAmount || null,
      is_active: true,
      delete_requested_by: null,
      delete_requested_at: null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as CouplePledge;
}

// Pengajuan hapus janji (harus disetujui kedua belah pihak)
export async function requestDeletePledge(pledgeId: string, userId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couple_pledges")
    .update({
      delete_requested_by: userId,
      delete_requested_at: new Date().toISOString(),
    })
    .eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

// Batalkan pengajuan hapus
export async function cancelDeleteRequest(pledgeId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couple_pledges")
    .update({
      delete_requested_by: null,
      delete_requested_at: null,
    })
    .eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

// Konfirmasi hapus janji oleh pasangan (resmi dihapus permanen)
export async function confirmDeletePledge(pledgeId: string): Promise<void> {
  return deletePledge(pledgeId);
}

export async function deletePledge(pledgeId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("couple_pledges").delete().eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

export async function togglePledgeActive(pledgeId: string, isActive: boolean): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("couple_pledges")
    .update({ is_active: isActive })
    .eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

// ── Invoices / Tagihan Denda ──────────────────────────────

export async function getPledgeInvoices(coupleId: string): Promise<PledgeInvoice[]> {
  if (isLocalDemoActive()) return [];
  const supabase = createClient();
  const { data, error } = await supabase
    .from("pledge_invoices")
    .select("*")
    .eq("couple_id", coupleId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as PledgeInvoice[]) || [];
}

export async function createPledgeInvoice(
  coupleId: string,
  pledgeId: string,
  pledgeText: string,
  issuerId: string,
  targetUserId: string,
  amount: number,
  note?: string
): Promise<PledgeInvoice> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("pledge_invoices")
    .insert({
      couple_id: coupleId,
      pledge_id: pledgeId,
      pledge_text: pledgeText,
      issuer_id: issuerId,
      target_user_id: targetUserId,
      amount,
      note: note?.trim() || null,
      status: "unpaid",
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PledgeInvoice;
}

// Bayar cicilan atau lunas untuk tagihan denda
export async function payInstallment(
  coupleId: string,
  targetUserId: string,
  payAmount: number,
  isClaimByDebtor: boolean = false
): Promise<void> {
  const paidAt = new Date().toISOString();

  const supabase = createClient();
  const { data: unpaidInvoices, error } = await supabase
    .from("pledge_invoices")
    .select("*")
    .eq("couple_id", coupleId)
    .eq("target_user_id", targetUserId)
    .neq("status", "paid")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  let remainingToPay = payAmount;
  for (const inv of (unpaidInvoices || [])) {
    if (remainingToPay <= 0) break;
    const currentPaid = inv.paid_amount || 0;
    const debtOnThis = inv.amount - currentPaid;

    if (remainingToPay >= debtOnThis) {
      const updates: Record<string, unknown> = {
        paid_amount: inv.amount,
        status: isClaimByDebtor ? "claimed" : "paid",
      };
      if (!isClaimByDebtor) updates.paid_at = paidAt;
      await supabase.from("pledge_invoices").update(updates).eq("id", inv.id);
      remainingToPay -= debtOnThis;
    } else {
      const updates: Record<string, unknown> = {
        paid_amount: currentPaid + remainingToPay,
      };
      if (isClaimByDebtor) updates.status = "claimed";
      await supabase.from("pledge_invoices").update(updates).eq("id", inv.id);
      remainingToPay = 0;
    }
  }
}

// Pelanggar klaim bahwa ia sudah transfer/bayar
export async function claimInvoicePaid(invoiceId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("pledge_invoices")
    .update({ status: "claimed" })
    .eq("id", invoiceId);
  if (error) throw new Error(error.message);
}

// Pihak yang dirugikan konfirmasi bahwa tagihan sudah lunas diterima
export async function confirmInvoicePaid(invoiceId: string): Promise<void> {
  const paidAt = new Date().toISOString();
  const supabase = createClient();
  const { error } = await supabase
    .from("pledge_invoices")
    .update({ status: "paid", paid_at: paidAt })
    .eq("id", invoiceId);
  if (error) throw new Error(error.message);
}

export async function cancelInvoice(invoiceId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("pledge_invoices").delete().eq("id", invoiceId);
  if (error) throw new Error(error.message);
}
