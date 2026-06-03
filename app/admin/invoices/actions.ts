"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function recordPayment(invoiceId: string, amount: number, method: string, reference?: string) {
  const supabase = await createClient();

  const { error: pErr } = await supabase.from("payments").insert({
    invoice_id: invoiceId,
    amount,
    method,
    reference: reference ?? null,
  });
  if (pErr) return { error: pErr.message };

  const { data: invoice, error: iErr } = await supabase
    .from("invoices")
    .select("amount_paid, total")
    .eq("id", invoiceId)
    .single();
  if (iErr || !invoice) return { error: "Invoice not found" };

  const newPaid = Number(invoice.amount_paid) + Number(amount);
  const status = newPaid >= Number(invoice.total) ? "paid" : "sent";

  const { error: uErr } = await supabase
    .from("invoices")
    .update({ amount_paid: newPaid, status })
    .eq("id", invoiceId);
  if (uErr) return { error: uErr.message };

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/invoices/${invoiceId}`);
  return { ok: true };
}

export async function voidInvoice(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("invoices").update({ status: "void" }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/invoices");
  return { ok: true };
}
