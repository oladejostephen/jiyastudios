"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertService(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    name: String(formData.get("name") || "").trim(),
    description: (formData.get("description") as string) || null,
    room_type: formData.get("room_type") as "photography" | "podcast" | "content",
    duration_minutes: Number(formData.get("duration_minutes") || 60),
    price: Number(formData.get("price") || 0),
    deposit_amount: Number(formData.get("deposit_amount") || 0),
    active: formData.get("active") === "on",
    sort_order: Number(formData.get("sort_order") || 0),
  };
  if (!payload.name) return { error: "Name required" };

  const { error } = id
    ? await supabase.from("services").update(payload).eq("id", id)
    : await supabase.from("services").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteService(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/services");
  return { ok: true };
}
