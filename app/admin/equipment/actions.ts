"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertEquipment(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    name: String(formData.get("name") || "").trim(),
    category: (formData.get("category") as string) || null,
    serial: (formData.get("serial") as string) || null,
    status: (formData.get("status") as string) || "available",
    notes: (formData.get("notes") as string) || null,
  };
  if (!payload.name) return { error: "Name required" };
  const { error } = id
    ? await supabase.from("equipment").update(payload).eq("id", id)
    : await supabase.from("equipment").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/equipment");
  return { ok: true };
}

export async function deleteEquipment(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("equipment").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/equipment");
  return { ok: true };
}

export async function checkOutEquipment(formData: FormData) {
  const supabase = await createClient();
  const equipment_id = String(formData.get("equipment_id"));
  const staff_id = (formData.get("staff_id") as string) || null;
  const notes = (formData.get("condition_notes") as string) || null;

  const { error: insErr } = await supabase.from("equipment_checkouts").insert({
    equipment_id,
    checked_out_to_staff_id: staff_id,
    condition_notes: notes,
  });
  if (insErr) return { error: insErr.message };

  await supabase.from("equipment").update({ status: "in_use" }).eq("id", equipment_id);
  revalidatePath("/admin/equipment");
  return { ok: true };
}

export async function checkInEquipment(checkoutId: string, equipmentId: string, conditionNotes?: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("equipment_checkouts")
    .update({
      checked_in_at: new Date().toISOString(),
      condition_notes: conditionNotes,
    })
    .eq("id", checkoutId);
  if (error) return { error: error.message };
  await supabase.from("equipment").update({ status: "available" }).eq("id", equipmentId);
  revalidatePath("/admin/equipment");
  return { ok: true };
}
