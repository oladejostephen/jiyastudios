"use server";

import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { addMinutes } from "date-fns";

const BookingInput = z.object({
  service_id: z.string().uuid(),
  room_id: z.string().uuid(),
  start_at: z.string(),
  full_name: z.string().min(2),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal("")).transform((v) => v || undefined),
  instagram: z.string().optional(),
  notes: z.string().optional(),
});

export async function createBooking(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = BookingInput.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { data: service, error: svcErr } = await supabase
    .from("services")
    .select("id, duration_minutes, price, deposit_amount, room_type")
    .eq("id", data.service_id)
    .single();
  if (svcErr || !service) return { error: "Service not found" };

  // Find existing client by phone, or create
  const { data: existingClient } = await supabase
    .from("clients")
    .select("id")
    .eq("phone", data.phone)
    .maybeSingle();

  let clientId = existingClient?.id;
  if (!clientId) {
    const { data: newClient, error: clientErr } = await supabase
      .from("clients")
      .insert({
        full_name: data.full_name,
        phone: data.phone,
        email: data.email,
        instagram: data.instagram,
      })
      .select("id")
      .single();
    if (clientErr || !newClient) return { error: "Could not create client record" };
    clientId = newClient.id;
  }

  const start = new Date(data.start_at);
  const end = addMinutes(start, service.duration_minutes);

  const { data: booking, error: bookingErr } = await supabase
    .from("bookings")
    .insert({
      client_id: clientId,
      service_id: service.id,
      room_id: data.room_id,
      start_at: start.toISOString(),
      end_at: end.toISOString(),
      status: "pending",
      total_amount: service.price,
      deposit_amount: service.deposit_amount,
      notes: data.notes,
    })
    .select("id")
    .single();

  if (bookingErr || !booking) {
    if (bookingErr?.code === "23P01") {
      return { error: "Sorry, that slot was just taken. Please pick another." };
    }
    return { error: bookingErr?.message ?? "Could not create booking" };
  }

  redirect(`/book/confirmation?id=${booking.id}`);
}
