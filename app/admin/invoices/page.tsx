import { createClient } from "@/lib/supabase/server";
import InvoicesView from "./invoices-view";

export default async function InvoicesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("invoices")
    .select("*, client:clients(full_name, phone)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
        <p className="text-sm text-muted-foreground">Auto-generated from bookings. Mark paid and send receipts.</p>
      </div>
      <InvoicesView invoices={(data ?? []) as any} />
    </div>
  );
}
