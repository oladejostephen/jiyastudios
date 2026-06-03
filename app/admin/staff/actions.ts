"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertStaff(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    full_name: String(formData.get("full_name") || "").trim(),
    phone: (formData.get("phone") as string) || null,
    email: (formData.get("email") as string) || null,
    role: formData.get("role") as string,
    active: formData.get("active") === "on",
  };
  if (!payload.full_name) return { error: "Name required" };
  const { error } = id
    ? await supabase.from("staff").update(payload).eq("id", id)
    : await supabase.from("staff").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function deleteStaff(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("staff").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function assignStaffToBooking(bookingId: string, staffId: string, role: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("staff_assignments").insert({
    booking_id: bookingId,
    staff_id: staffId,
    role,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/calendar");
  return { ok: true };
}
