import { createClient } from "@/lib/supabase/server";
import ExpensesView from "./expenses-view";
import { startOfMonth, endOfMonth, format } from "date-fns";

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const sp = await searchParams;
  const monthAnchor = sp.month ? new Date(sp.month + "-01") : new Date();
  const start = startOfMonth(monthAnchor);
  const end = endOfMonth(monthAnchor);

  const supabase = await createClient();
  const [{ data: expenses }, { data: monthExpenses }, { data: bookings }] = await Promise.all([
    supabase.from("expenses").select("*, paid_by_staff:staff(full_name)").order("spent_on", { ascending: false }).limit(200),
    supabase
      .from("expenses")
      .select("amount, category")
      .gte("spent_on", format(start, "yyyy-MM-dd"))
      .lte("spent_on", format(end, "yyyy-MM-dd")),
    supabase
      .from("bookings")
      .select("total_amount, status")
      .gte("start_at", start.toISOString())
      .lte("start_at", end.toISOString()),
  ]);

  const monthExpenseTotal = (monthExpenses ?? []).reduce((s, e: any) => s + Number(e.amount), 0);
  const monthRevenue = (bookings ?? [])
    .filter((b: any) => b.status !== "cancelled")
    .reduce((s: number, b: any) => s + Number(b.total_amount), 0);
  const byCategory = (monthExpenses ?? []).reduce<Record<string, number>>((acc, e: any) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
        <p className="text-sm text-muted-foreground">Track spending and see this month's P&L at a glance.</p>
      </div>
      <ExpensesView
        expenses={(expenses ?? []) as any}
        month={format(monthAnchor, "yyyy-MM")}
        monthLabel={format(monthAnchor, "MMMM yyyy")}
        monthRevenue={monthRevenue}
        monthExpenseTotal={monthExpenseTotal}
        byCategory={byCategory}
      />
    </div>
  );
}
