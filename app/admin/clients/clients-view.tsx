"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { waLink } from "@/lib/whatsapp";
import { dateOnly, money } from "@/lib/format";
import { MessageCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { upsertClient, deleteClient } from "./actions";

interface ClientRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  instagram: string | null;
  birthday: string | null;
  tags: string[];
  notes: string | null;
  bookings?: { id: string; start_at: string; status: string; total_amount: number; service: { name: string } | null }[];
}

export default function ClientsView({ clients }: { clients: ClientRow[] }) {
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return clients;
    return clients.filter(
      (c) =>
        c.full_name.toLowerCase().includes(s) ||
        c.phone.toLowerCase().includes(s) ||
        c.email?.toLowerCase().includes(s) ||
        c.tags.some((t) => t.toLowerCase().includes(s)),
    );
  }, [clients, q]);

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertClient(formData);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Saved");
        setEditing(null);
        setCreating(false);
      }
    });
  }

  function remove(id: string) {
    if (!confirm("Delete this client? Past bookings will block deletion.")) return;
    startTransition(async () => {
      const res = await deleteClient(id);
      if (res.error) toast.error(res.error);
      else toast.success("Deleted");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, phone, tag…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> New client
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New client</DialogTitle>
            </DialogHeader>
            <ClientForm onSave={save} pending={pending} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Sessions</TableHead>
              <TableHead>Lifetime value</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No clients found.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((c) => {
              const completed = (c.bookings ?? []).filter((b) => b.status !== "cancelled");
              const ltv = completed.reduce((s, b) => s + Number(b.total_amount), 0);
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-medium">{c.full_name}</div>
                    {c.instagram && <div className="text-xs text-muted-foreground">{c.instagram}</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{c.phone}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <Badge key={t} variant="secondary">{t}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{completed.length}</TableCell>
                  <TableCell>{money(ltv)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <a
                        href={waLink(c.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border hover:bg-secondary"
                        title="WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                      <Button size="icon" variant="ghost" onClick={() => setEditing(c)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(c.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit client</DialogTitle>
          </DialogHeader>
          {editing && <ClientForm client={editing} onSave={save} pending={pending} />}
          {editing && editing.bookings && editing.bookings.length > 0 && (
            <div className="border-t pt-3">
              <div className="mb-2 text-sm font-medium">Booking history</div>
              <ul className="space-y-1 text-xs">
                {editing.bookings.slice(0, 8).map((b) => (
                  <li key={b.id} className="flex justify-between">
                    <span>
                      {dateOnly(b.start_at)} · {b.service?.name}
                    </span>
                    <span className="text-muted-foreground">
                      {b.status} · {money(b.total_amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ClientForm({
  client,
  onSave,
  pending,
}: {
  client?: ClientRow;
  onSave: (fd: FormData) => void;
  pending: boolean;
}) {
  return (
    <form
      action={onSave}
      className="space-y-3"
    >
      {client && <input type="hidden" name="id" value={client.id} />}
      <div>
        <Label htmlFor="full_name">Full name</Label>
        <Input id="full_name" name="full_name" required defaultValue={client?.full_name} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" required defaultValue={client?.phone} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={client?.email ?? ""} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="instagram">Instagram</Label>
          <Input id="instagram" name="instagram" defaultValue={client?.instagram ?? ""} />
        </div>
        <div>
          <Label htmlFor="birthday">Birthday</Label>
          <Input id="birthday" name="birthday" type="date" defaultValue={client?.birthday ?? ""} />
        </div>
      </div>
      <div>
        <Label htmlFor="tags">Tags (comma separated)</Label>
        <Input id="tags" name="tags" defaultValue={client?.tags.join(", ")} placeholder="VIP, podcaster, brand" />
      </div>
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" defaultValue={client?.notes ?? ""} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
