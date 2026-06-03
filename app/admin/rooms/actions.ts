"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertRoom(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    name: String(formData.get("name") || "").trim(),
    type: formData.get("type") as "photography" | "podcast" | "content",
    capacity: Number(formData.get("capacity") || 1),
    hourly_rate: formData.get("hourly_rate") ? Number(formData.get("hourly_rate")) : null,
    active: formData.get("active") === "on",
  };
  if (!payload.name) return { error: "Name required" };
  const { error } = id
    ? await supabase.from("rooms").update(payload).eq("id", id)
    : await supabase.from("rooms").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/rooms");
  return { ok: true };
}

export async function deleteRoom(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("rooms").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/rooms");
  return { ok: true };
}
