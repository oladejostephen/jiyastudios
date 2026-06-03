"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertExpense(formData: FormData) {
  const supabase = await createClient();
  const id = formData.get("id") as string | null;
  const payload = {
    category: String(formData.get("category") || "").trim(),
    description: (formData.get("description") as string) || null,
    amount: Number(formData.get("amount") || 0),
    spent_on: (formData.get("spent_on") as string) || new Date().toISOString().slice(0, 10),
    vendor: (formData.get("vendor") as string) || null,
  };
  if (!payload.category || payload.amount <= 0) return { error: "Category and amount required" };

  const { error } = id
    ? await supabase.from("expenses").update(payload).eq("id", id)
    : await supabase.from("expenses").insert(payload);
  if (error) return { error: error.message };
  revalidatePath("/admin/expenses");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteExpense(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/expenses");
  return { ok: true };
}
