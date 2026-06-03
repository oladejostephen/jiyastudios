"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertClient(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    full_name: String(formData.get("full_name") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    email: (formData.get("email") as string) || null,
    instagram: (formData.get("instagram") as string) || null,
    birthday: (formData.get("birthday") as string) || null,
    notes: (formData.get("notes") as string) || null,
    tags: ((formData.get("tags") as string) || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
  if (!payload.full_name || !payload.phone) return { error: "Name and phone required" };

  const { error } = id
    ? await supabase.from("clients").update(payload).eq("id", id)
    : await supabase.from("clients").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/clients");
  return { ok: true };
}

export async function deleteClient(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("clients").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/clients");
  return { ok: true };
}
