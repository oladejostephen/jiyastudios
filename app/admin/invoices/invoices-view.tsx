"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { money, dateOnly } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { MessageCircle, FileText } from "lucide-react";

interface Row {
  id: string;
  number: string;
  status: string;
  issued_at: string;
  total: number;
  amount_paid: number;
  client?: { full_name: string; phone: string } | null;
}

const variant: Record<string, "success" | "warning" | "muted" | "destructive"> = {
  paid: "success",
  sent: "warning",
  draft: "muted",
  overdue: "destructive",
  void: "muted",
};

export default function InvoicesView({ invoices }: { invoices: Row[] }) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Issued</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Paid</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                No invoices yet. Generate one from a booking.
              </TableCell>
            </TableRow>
          )}
          {invoices.map((inv) => {
            const balance = Number(inv.total) - Number(inv.amount_paid);
            return (
              <TableRow key={inv.id}>
                <TableCell className="font-medium">{inv.number}</TableCell>
                <TableCell>{inv.client?.full_name}</TableCell>
                <TableCell className="text-xs">{dateOnly(inv.issued_at)}</TableCell>
                <TableCell><Badge variant={variant[inv.status] ?? "muted"}>{inv.status}</Badge></TableCell>
                <TableCell className="text-right">{money(inv.total)}</TableCell>
                <TableCell className="text-right">{money(inv.amount_paid)}</TableCell>
                <TableCell className="text-right">{money(balance)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {inv.client?.phone && balance > 0 && (
                      <a
                        href={waLink(
                          inv.client.phone,
                          `Hi ${inv.client.full_name}, here's your invoice ${inv.number} with a balance of ${money(balance)}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border hover:bg-secondary"
                        title="WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/invoices/${inv.id}`}>
                        <FileText className="h-3.5 w-3.5" /> Open
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
