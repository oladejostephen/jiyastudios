import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { money, dateTime, timeOnly } from "@/lib/format";
import { startOfMonth, endOfMonth, startOfDay, endOfDay } from "date-fns";
import { Calendar, DollarSign, Wallet, Users } from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const now = new Date();
  const monthStart = startOfMonth(now).toISOString();
  const monthEnd = endOfMonth(now).toISOString();
  const todayStart = startOfDay(now).toISOString();
  const todayEnd = endOfDay(now).toISOString();

  const [
    { data: todayBookings },
    { data: monthBookings },
    { data: monthExpenses },
    { count: clientCount },
  ] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, client:clients(full_name), service:services(name), room:rooms(name)")
      .gte("start_at", todayStart)
      .lte("start_at", todayEnd)
      .neq("status", "cancelled")
      .order("start_at"),
    supabase
      .from("bookings")
      .select("total_amount, status")
      .gte("start_at", monthStart)
      .lte("start_at", monthEnd),
    supabase
      .from("expenses")
      .select("amount")
      .gte("spent_on", monthStart.slice(0, 10))
      .lte("spent_on", monthEnd.slice(0, 10)),
    supabase.from("clients").select("*", { count: "exact", head: true }),
  ]);

  const revenue = (monthBookings ?? [])
    .filter((b: any) => b.status !== "cancelled")
    .reduce((s: number, b: any) => s + Number(b.total_amount), 0);
  const expenses = (monthExpenses ?? []).reduce((s, e: any) => s + Number(e.amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">A quick look at today and this month.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Calendar} label="Bookings today" value={(todayBookings ?? []).length.toString()} />
        <Stat icon={DollarSign} label="Revenue this month" value={money(revenue)} />
        <Stat icon={Wallet} label="Expenses this month" value={money(expenses)} />
        <Stat icon={Users} label="Total clients" value={(clientCount ?? 0).toString()} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Today's schedule</CardTitle>
          <Link href="/admin/calendar" className="text-sm text-muted-foreground hover:underline">
            View calendar →
          </Link>
        </CardHeader>
        <CardContent>
          {(todayBookings ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No bookings today.</p>
          ) : (
            <ul className="divide-y">
              {(todayBookings ?? []).map((b: any) => (
                <li key={b.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <div className="font-medium">
                      {timeOnly(b.start_at)} · {b.client?.full_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {b.service?.name} · {b.room?.name}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-lg font-semibold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "success" | "warning" | "muted" | "destructive"> = {
    confirmed: "success",
    pending: "warning",
    completed: "muted",
    cancelled: "destructive",
    no_show: "destructive",
  };
  return <Badge variant={map[status] ?? "muted"}>{status}</Badge>;
}
