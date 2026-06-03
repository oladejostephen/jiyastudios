import { createClient } from "@/lib/supabase/server";
import CalendarView from "./calendar-view";
import { startOfWeek, endOfWeek, addDays, startOfDay } from "date-fns";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const sp = await searchParams;
  const anchor = sp.week ? new Date(sp.week) : new Date();
  const start = startOfWeek(anchor, { weekStartsOn: 1 });
  const end = endOfWeek(anchor, { weekStartsOn: 1 });

  const supabase = await createClient();
  const [{ data: bookings }, { data: rooms }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, client:clients(full_name, phone), service:services(name), room:rooms(name, type)")
      .gte("start_at", startOfDay(start).toISOString())
      .lte("start_at", addDays(end, 1).toISOString())
      .neq("status", "cancelled")
      .order("start_at"),
    supabase.from("rooms").select("*").eq("active", true),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="text-sm text-muted-foreground">Week of {start.toDateString()}</p>
        </div>
      </div>
      <CalendarView weekStart={start.toISOString()} bookings={(bookings ?? []) as any} rooms={(rooms ?? []) as any} />
    </div>
  );
}
