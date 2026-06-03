"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateBookingStatus(id: string, status: string) {
  const supabase = await createClient();
  const patch: any = { status };
  if (status === "confirmed") {
    patch.deposit_paid = true;
    patch.deposit_paid_at = new Date().toISOString();
  }
  const { error } = await supabase.from("bookings").update(patch).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  return { ok: true };
}

export async function createInvoiceFromBooking(bookingId: string) {
  const supabase = await createClient();
  const { data: booking, error: bErr } = await supabase
    .from("bookings")
    .select("*, service:services(name, price)")
    .eq("id", bookingId)
    .single();
  if (bErr || !booking) return { error: "Booking not found" };

  const { data: numberRow } = await supabase.rpc("gen_invoice_number");
  const number = numberRow as unknown as string;

  const { data: invoice, error: invErr } = await supabase
    .from("invoices")
    .insert({
      number,
      booking_id: bookingId,
      client_id: booking.client_id,
      status: "sent",
      subtotal: booking.total_amount,
      total: booking.total_amount,
      amount_paid: booking.deposit_paid ? booking.deposit_amount : 0,
    })
    .select("id")
    .single();
  if (invErr || !invoice) return { error: invErr?.message ?? "Could not create invoice" };

  await supabase.from("invoice_items").insert({
    invoice_id: invoice.id,
    description: booking.service?.name ?? "Session",
    quantity: 1,
    unit_price: booking.total_amount,
  });

  revalidatePath("/admin/invoices");
  return { id: invoice.id };
}
