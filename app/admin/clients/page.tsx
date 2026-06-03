import { createClient } from "@/lib/supabase/server";
import ClientsView from "./clients-view";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("*, bookings:bookings(id, start_at, status, total_amount, service:services(name))")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">Everyone who's booked with you.</p>
        </div>
      </div>
      <ClientsView clients={(data ?? []) as any} />
    </div>
  );
}
