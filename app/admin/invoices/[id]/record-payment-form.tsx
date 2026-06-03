"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { recordPayment } from "../actions";

export default function RecordPaymentForm({ invoiceId, balance }: { invoiceId: string; balance: number }) {
  const [amount, setAmount] = useState(balance);
  const [method, setMethod] = useState("transfer");
  const [reference, setReference] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await recordPayment(invoiceId, Number(amount), method, reference || undefined);
      if (res.error) toast.error(res.error);
      else toast.success("Payment recorded");
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <div>
        <Label htmlFor="amount">Amount</Label>
        <Input id="amount" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      </div>
      <div>
        <Label>Method</Label>
        <Select value={method} onValueChange={setMethod}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="cash">Cash</SelectItem>
            <SelectItem value="transfer">Bank transfer</SelectItem>
            <SelectItem value="paystack">Paystack</SelectItem>
            <SelectItem value="pos">POS</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="reference">Reference (optional)</Label>
        <Input id="reference" value={reference} onChange={(e) => setReference(e.target.value)} />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Record"}</Button>
    </form>
  );
}
