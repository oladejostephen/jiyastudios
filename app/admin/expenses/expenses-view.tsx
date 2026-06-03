"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money, dateOnly } from "@/lib/format";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { upsertExpense, deleteExpense } from "./actions";
import type { Expense } from "@/lib/types/db";

const CATEGORIES = ["Rent", "Utilities", "Equipment", "Supplies", "Salaries", "Marketing", "Travel", "Food", "Other"];

export default function ExpensesView({
  expenses,
  month,
  monthLabel,
  monthRevenue,
  monthExpenseTotal,
  byCategory,
}: {
  expenses: Expense[];
  month: string;
  monthLabel: string;
  monthRevenue: number;
  monthExpenseTotal: number;
  byCategory: Record<string, number>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Expense | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  const profit = monthRevenue - monthExpenseTotal;

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertExpense(formData);
      if (res.error) toast.error(res.error);
      else { toast.success("Saved"); setEditing(null); setCreating(false); }
    });
  }
  function remove(id: string) {
    if (!confirm("Delete this expense?")) return;
    startTransition(async () => {
      const res = await deleteExpense(id);
      if (res.error) toast.error(res.error); else toast.success("Deleted");
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">P&L · {monthLabel}</CardTitle>
          <input
            type="month"
            value={month}
            onChange={(e) => router.push(`/admin/expenses?month=${e.target.value}`)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          />
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Revenue" value={money(monthRevenue)} tone="positive" />
            <Metric label="Expenses" value={money(monthExpenseTotal)} tone="negative" />
            <Metric label="Net profit" value={money(profit)} tone={profit >= 0 ? "positive" : "negative"} bold />
          </div>
          {Object.keys(byCategory).length > 0 && (
            <div className="mt-5 border-t pt-4">
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Expenses by category</div>
              <ul className="space-y-1 text-sm">
                {Object.entries(byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, amt]) => (
                    <li key={cat} className="flex justify-between">
                      <span>{cat}</span>
                      <span>{money(amt)}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">All expenses</h2>
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New expense</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New expense</DialogTitle></DialogHeader>
              <ExpenseForm onSave={save} pending={pending} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No expenses logged.</TableCell>
                </TableRow>
              )}
              {expenses.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap">{dateOnly(e.spent_on)}</TableCell>
                  <TableCell>{e.category}</TableCell>
                  <TableCell>{e.description}</TableCell>
                  <TableCell>{e.vendor}</TableCell>
                  <TableCell className="text-right">{money(e.amount)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" onClick={() => setEditing(e)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(e.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit expense</DialogTitle></DialogHeader>
          {editing && <ExpenseForm expense={editing} onSave={save} pending={pending} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Metric({ label, value, tone, bold }: { label: string; value: string; tone: "positive" | "negative" | "neutral"; bold?: boolean }) {
  const color = tone === "positive" ? "text-emerald-600" : tone === "negative" ? "text-red-600" : "";
  return (
    <div className="rounded-md border bg-card p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 ${bold ? "text-2xl font-semibold" : "text-xl font-medium"} ${color}`}>{value}</div>
    </div>
  );
}

function ExpenseForm({ expense, onSave, pending }: { expense?: Expense; onSave: (fd: FormData) => void; pending: boolean }) {
  return (
    <form action={onSave} className="space-y-3">
      {expense && <input type="hidden" name="id" value={expense.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="spent_on">Date</Label>
          <Input id="spent_on" name="spent_on" type="date" required defaultValue={expense?.spent_on ?? new Date().toISOString().slice(0, 10)} />
        </div>
        <div>
          <Label htmlFor="amount">Amount (₦)</Label>
          <Input id="amount" name="amount" type="number" min={1} required defaultValue={expense?.amount} />
        </div>
      </div>
      <div>
        <Label htmlFor="category">Category</Label>
        <Input id="category" name="category" required list="categories" defaultValue={expense?.category} />
        <datalist id="categories">
          {CATEGORIES.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>
      <div>
        <Label htmlFor="vendor">Vendor (optional)</Label>
        <Input id="vendor" name="vendor" defaultValue={expense?.vendor ?? ""} />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={expense?.description ?? ""} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
