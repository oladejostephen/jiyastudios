import { createClient } from "@/lib/supabase/server";
import BookingsTable from "./bookings-table";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  let q = supabase
    .from("bookings")
    .select("*, client:clients(full_name, phone), service:services(name), room:rooms(name)")
    .order("start_at", { ascending: false })
    .limit(200);

  if (sp.status) q = q.eq("status", sp.status);

  const { data } = await q;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
        <p className="text-sm text-muted-foreground">All sessions, latest first.</p>
      </div>
      <BookingsTable bookings={(data ?? []) as any} />
    </div>
  );
}
