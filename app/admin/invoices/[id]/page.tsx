import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { money, dateOnly } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RecordPaymentForm from "./record-payment-form";
import PrintButton from "./print-button";
import { ArrowLeft } from "lucide-react";

export default async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: invoice }, { data: items }, { data: payments }] = await Promise.all([
    supabase.from("invoices").select("*, client:clients(full_name, phone, email)").eq("id", id).single(),
    supabase.from("invoice_items").select("*").eq("invoice_id", id),
    supabase.from("payments").select("*").eq("invoice_id", id).order("paid_at"),
  ]);

  if (!invoice) notFound();

  const balance = Number(invoice.total) - Number(invoice.amount_paid);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/invoices"><ArrowLeft className="h-4 w-4" /> Back</Link>
        </Button>
        <PrintButton />
      </div>

      <Card className="print:border-0 print:shadow-none">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-xl">Invoice {invoice.number}</CardTitle>
            <div className="mt-1 text-sm text-muted-foreground">
              Issued {dateOnly(invoice.issued_at)} · {invoice.due_at ? `Due ${dateOnly(invoice.due_at)}` : "Due on receipt"}
            </div>
          </div>
          <div className="text-right">
            <div className="font-semibold">{process.env.NEXT_PUBLIC_STUDIO_NAME}</div>
            <div className="text-xs text-muted-foreground">{process.env.NEXT_PUBLIC_STUDIO_PHONE}</div>
            <div className="mt-2"><Badge>{invoice.status}</Badge></div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="text-xs text-muted-foreground">Billed to</div>
            <div className="font-medium">{invoice.client?.full_name}</div>
            <div className="text-sm text-muted-foreground">{invoice.client?.phone}</div>
            {invoice.client?.email && <div className="text-sm text-muted-foreground">{invoice.client.email}</div>}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit price</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(items ?? []).map((it: any) => (
                <TableRow key={it.id}>
                  <TableCell>{it.description}</TableCell>
                  <TableCell className="text-right">{it.quantity}</TableCell>
                  <TableCell className="text-right">{money(it.unit_price)}</TableCell>
                  <TableCell className="text-right">{money(it.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1 text-sm">
              <Row label="Subtotal" value={money(invoice.subtotal)} />
              {Number(invoice.discount) > 0 && <Row label="Discount" value={`-${money(invoice.discount)}`} />}
              {Number(invoice.tax) > 0 && <Row label="Tax" value={money(invoice.tax)} />}
              <Row label="Total" value={money(invoice.total)} bold />
              <Row label="Paid" value={money(invoice.amount_paid)} />
              <Row label="Balance" value={money(balance)} bold />
            </div>
          </div>

          {payments && payments.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Payment history</h3>
              <ul className="space-y-1 text-sm">
                {payments.map((p: any) => (
                  <li key={p.id} className="flex justify-between border-b py-1">
                    <span>{dateOnly(p.paid_at)} · {p.method}{p.reference ? ` · ${p.reference}` : ""}</span>
                    <span>{money(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {balance > 0 && invoice.status !== "void" && (
            <div className="border-t pt-4 print:hidden">
              <h3 className="mb-2 text-sm font-semibold">Record a payment</h3>
              <RecordPaymentForm invoiceId={invoice.id} balance={balance} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t pt-1 font-semibold" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
