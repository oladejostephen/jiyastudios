"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { money, dateTime } from "@/lib/format";
import { waLink, templates } from "@/lib/whatsapp";
import { toast } from "sonner";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateBookingStatus, createInvoiceFromBooking } from "./actions";
import { MessageCircle, FileText, CheckCircle, XCircle } from "lucide-react";

interface BookingRow {
  id: string;
  status: string;
  start_at: string;
  total_amount: number;
  deposit_amount: number;
  deposit_paid: boolean;
  client?: { full_name: string; phone: string };
  service?: { name: string };
  room?: { name: string };
}

const statusVariant: Record<string, "success" | "warning" | "muted" | "destructive"> = {
  confirmed: "success",
  pending: "warning",
  completed: "muted",
  cancelled: "destructive",
  no_show: "destructive",
};

export default function BookingsTable({ bookings }: { bookings: BookingRow[] }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function setStatus(id: string, status: string) {
    startTransition(async () => {
      const res = await updateBookingStatus(id, status);
      if (res.error) toast.error(res.error);
      else toast.success(`Marked ${status}`);
    });
  }

  function makeInvoice(id: string) {
    startTransition(async () => {
      const res = await createInvoiceFromBooking(id);
      if ("error" in res) toast.error(res.error);
      else {
        toast.success("Invoice created");
        router.push(`/admin/invoices`);
      }
    });
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Client</TableHead>
            <TableHead>Service</TableHead>
            <TableHead>When</TableHead>
            <TableHead>Room</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                No bookings yet.
              </TableCell>
            </TableRow>
          )}
          {bookings.map((b) => (
            <TableRow key={b.id} id={b.id}>
              <TableCell>
                <div className="font-medium">{b.client?.full_name}</div>
                <div className="text-xs text-muted-foreground">{b.client?.phone}</div>
              </TableCell>
              <TableCell>{b.service?.name}</TableCell>
              <TableCell className="whitespace-nowrap">{dateTime(b.start_at)}</TableCell>
              <TableCell>{b.room?.name}</TableCell>
              <TableCell>
                <Badge variant={statusVariant[b.status] ?? "muted"}>{b.status}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <div>{money(b.total_amount)}</div>
                {!b.deposit_paid && b.deposit_amount > 0 && (
                  <div className="text-xs text-amber-600">deposit due</div>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex flex-wrap justify-end gap-1">
                  {b.client?.phone && (
                    <a
                      href={waLink(
                        b.client.phone,
                        templates.bookingConfirmed(
                          b.client.full_name,
                          b.service?.name ?? "session",
                          dateTime(b.start_at),
                        ),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs hover:bg-secondary"
                      title="WhatsApp the client"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WA
                    </a>
                  )}
                  {b.status === "pending" && (
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => setStatus(b.id, "confirmed")}>
                      <CheckCircle className="h-3.5 w-3.5" /> Confirm
                    </Button>
                  )}
                  {b.status !== "cancelled" && b.status !== "completed" && (
                    <Button size="sm" variant="ghost" disabled={pending} onClick={() => setStatus(b.id, "cancelled")}>
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  )}
                  {b.status === "confirmed" && (
                    <Button size="sm" variant="ghost" disabled={pending} onClick={() => setStatus(b.id, "completed")}>
                      Mark done
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" disabled={pending} onClick={() => makeInvoice(b.id)}>
                    <FileText className="h-3.5 w-3.5" /> Invoice
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
