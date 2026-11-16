import { createClient } from "@/lib/supabase/client";
import { CouplePledge, PledgeInvoice } from "@/types/database";
import { isMockMode, getMockStore, saveMockStore, getCurrentMockProfile } from "@/lib/mockData";

export async function getPledges(coupleId: string): Promise<CouplePledge[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return (store.pledges || []).filter((p) => p.couple_id === coupleId);
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    const { profile: me } = getCurrentMockProfile();
    const pledge: CouplePledge = {
      id: `pledge-${Date.now()}`,
      couple_id: coupleId,
      created_by_id: me.id,
      pledge_text: pledgeText.trim(),
      penalty_description: penaltyDescription.trim(),
      penalty_amount: penaltyAmount,
      is_active: true,
      delete_requested_by: null,
      delete_requested_at: null,
      created_at: new Date().toISOString(),
    };
    if (!store.pledges) store.pledges = [];
    store.pledges.unshift(pledge);
    saveMockStore(store);
    return pledge;
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    const pledge = (store.pledges || []).find((p) => p.id === pledgeId);
    if (pledge) {
      pledge.delete_requested_by = userId;
      pledge.delete_requested_at = new Date().toISOString();
      saveMockStore(store);
    }
    return;
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    const pledge = (store.pledges || []).find((p) => p.id === pledgeId);
    if (pledge) {
      pledge.delete_requested_by = null;
      pledge.delete_requested_at = null;
      saveMockStore(store);
    }
    return;
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    store.pledges = (store.pledges || []).filter((p) => p.id !== pledgeId);
    saveMockStore(store);
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("couple_pledges").delete().eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

export async function togglePledgeActive(pledgeId: string, isActive: boolean): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    const pledge = (store.pledges || []).find((p) => p.id === pledgeId);
    if (pledge) pledge.is_active = isActive;
    saveMockStore(store);
    return;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from("couple_pledges")
    .update({ is_active: isActive })
    .eq("id", pledgeId);
  if (error) throw new Error(error.message);
}

// ── Invoices / Tagihan Denda ──────────────────────────────

export async function getPledgeInvoices(coupleId: string): Promise<PledgeInvoice[]> {
  if (isMockMode()) {
    const store = getMockStore();
    return (store.pledgeInvoices || []).filter((inv) => inv.couple_id === coupleId);
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    const invoice: PledgeInvoice = {
      id: `inv-${Date.now()}`,
      couple_id: coupleId,
      pledge_id: pledgeId,
      pledge_text: pledgeText,
      issuer_id: issuerId,
      target_user_id: targetUserId,
      amount,
      note: note?.trim() || null,
      status: "unpaid",
      created_at: new Date().toISOString(),
    };
    if (!store.pledgeInvoices) store.pledgeInvoices = [];
    store.pledgeInvoices.unshift(invoice);
    saveMockStore(store);
    return invoice;
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    let remainingToPay = payAmount;
    const unpaidList = (store.pledgeInvoices || []).filter(
      (inv) => inv.couple_id === coupleId && inv.target_user_id === targetUserId && inv.status !== "paid"
    );

    for (const inv of unpaidList) {
      if (remainingToPay <= 0) break;
      const currentPaid = inv.paid_amount || 0;
      const debtOnThis = inv.amount - currentPaid;

      if (remainingToPay >= debtOnThis) {
        inv.paid_amount = inv.amount;
        remainingToPay -= debtOnThis;
        if (!isClaimByDebtor) {
          inv.status = "paid";
          inv.paid_at = paidAt;
        } else {
          inv.status = "claimed";
        }
      } else {
        inv.paid_amount = currentPaid + remainingToPay;
        remainingToPay = 0;
        if (isClaimByDebtor) {
          inv.status = "claimed";
        }
      }
    }
    saveMockStore(store);
    return;
  }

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
  if (isMockMode()) {
    const store = getMockStore();
    const invoice = (store.pledgeInvoices || []).find((i) => i.id === invoiceId);
    if (invoice) {
      invoice.status = "claimed";
      saveMockStore(store);
    }
    return;
  }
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
  if (isMockMode()) {
    const store = getMockStore();
    const invoice = (store.pledgeInvoices || []).find((i) => i.id === invoiceId);
    if (invoice) {
      invoice.status = "paid";
      invoice.paid_at = paidAt;
      saveMockStore(store);
    }
    return;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from("pledge_invoices")
    .update({ status: "paid", paid_at: paidAt })
    .eq("id", invoiceId);
  if (error) throw new Error(error.message);
}

export async function cancelInvoice(invoiceId: string): Promise<void> {
  if (isMockMode()) {
    const store = getMockStore();
    store.pledgeInvoices = (store.pledgeInvoices || []).filter((i) => i.id !== invoiceId);
    saveMockStore(store);
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("pledge_invoices").delete().eq("id", invoiceId);
  if (error) throw new Error(error.message);
}
