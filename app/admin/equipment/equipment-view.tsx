"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dateTime } from "@/lib/format";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { upsertEquipment, deleteEquipment, checkOutEquipment, checkInEquipment } from "./actions";
import type { Equipment } from "@/lib/types/db";

interface CheckoutRow {
  id: string;
  equipment_id: string;
  checked_out_at: string;
  checked_in_at: string | null;
  condition_notes: string | null;
  staff?: { full_name: string } | null;
  booking?: { id: string; client?: { full_name: string } | null } | null;
  equipment?: { name: string } | null;
}

const statusVariant: Record<string, "success" | "warning" | "destructive" | "muted"> = {
  available: "success",
  in_use: "warning",
  maintenance: "muted",
  lost: "destructive",
};

export default function EquipmentView({
  equipment,
  openCheckouts,
  staff,
  recentCheckouts,
}: {
  equipment: Equipment[];
  openCheckouts: CheckoutRow[];
  staff: { id: string; full_name: string }[];
  recentCheckouts: CheckoutRow[];
}) {
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [creating, setCreating] = useState(false);
  const [checkingOut, setCheckingOut] = useState<Equipment | null>(null);
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertEquipment(formData);
      if (res.error) toast.error(res.error);
      else { toast.success("Saved"); setEditing(null); setCreating(false); }
    });
  }
  function remove(id: string) {
    if (!confirm("Delete this equipment?")) return;
    startTransition(async () => {
      const res = await deleteEquipment(id);
      if (res.error) toast.error(res.error); else toast.success("Deleted");
    });
  }
  function doCheckout(formData: FormData) {
    startTransition(async () => {
      const res = await checkOutEquipment(formData);
      if (res.error) toast.error(res.error);
      else { toast.success("Checked out"); setCheckingOut(null); }
    });
  }
  function doCheckin(checkoutId: string, equipmentId: string) {
    const notes = prompt("Condition notes on return (optional)") || undefined;
    startTransition(async () => {
      const res = await checkInEquipment(checkoutId, equipmentId, notes);
      if (res.error) toast.error(res.error); else toast.success("Checked in");
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Currently checked out ({openCheckouts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {openCheckouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Everything is in the studio.</p>
          ) : (
            <ul className="divide-y">
              {openCheckouts.map((co) => {
                const eq = equipment.find((e) => e.id === co.equipment_id);
                return (
                  <li key={co.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <div className="font-medium">{eq?.name ?? co.equipment?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        with {co.staff?.full_name ?? "—"} · out {dateTime(co.checked_out_at)}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => doCheckin(co.id, co.equipment_id)}>
                      <ArrowDownToLine className="h-3.5 w-3.5" /> Check in
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Inventory</h2>
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New item</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New equipment</DialogTitle></DialogHeader>
              <EquipmentForm onSave={save} pending={pending} />
            </DialogContent>
          </Dialog>
        </div>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Serial</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipment.length === 0 && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No equipment yet.</TableCell></TableRow>}
              {equipment.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.name}</TableCell>
                  <TableCell>{e.category}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{e.serial}</TableCell>
                  <TableCell><Badge variant={statusVariant[e.status]}>{e.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {e.status === "available" && (
                        <Button size="sm" variant="outline" onClick={() => setCheckingOut(e)}>
                          <ArrowUpFromLine className="h-3.5 w-3.5" /> Check out
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => setEditing(e)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(e.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {recentCheckouts.length > 0 && (
        <div>
          <h2 className="mb-2 text-base font-semibold">Recent checkout history</h2>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Out</TableHead>
                  <TableHead>In</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentCheckouts.map((co) => (
                  <TableRow key={co.id}>
                    <TableCell>{co.equipment?.name}</TableCell>
                    <TableCell>{co.staff?.full_name ?? "—"}</TableCell>
                    <TableCell className="text-xs">{dateTime(co.checked_out_at)}</TableCell>
                    <TableCell className="text-xs">{co.checked_in_at ? dateTime(co.checked_in_at) : <Badge variant="warning">open</Badge>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit equipment</DialogTitle></DialogHeader>
          {editing && <EquipmentForm equipment={editing} onSave={save} pending={pending} />}
        </DialogContent>
      </Dialog>

      <Dialog open={!!checkingOut} onOpenChange={(o) => !o && setCheckingOut(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Check out {checkingOut?.name}</DialogTitle></DialogHeader>
          {checkingOut && (
            <form action={doCheckout} className="space-y-3">
              <input type="hidden" name="equipment_id" value={checkingOut.id} />
              <div>
                <Label htmlFor="staff_id">To staff member</Label>
                <select id="staff_id" name="staff_id" required className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Select…</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="condition_notes">Condition notes</Label>
                <Textarea id="condition_notes" name="condition_notes" placeholder="e.g. battery 80%, no scratches" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={pending}>Check out</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EquipmentForm({ equipment, onSave, pending }: { equipment?: Equipment; onSave: (fd: FormData) => void; pending: boolean }) {
  const [status, setStatus] = useState(equipment?.status ?? "available");
  return (
    <form action={onSave} className="space-y-3">
      {equipment && <input type="hidden" name="id" value={equipment.id} />}
      <input type="hidden" name="status" value={status} />
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={equipment?.name} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Input id="category" name="category" placeholder="Camera, Lens, Mic…" defaultValue={equipment?.category ?? ""} />
        </div>
        <div>
          <Label htmlFor="serial">Serial</Label>
          <Input id="serial" name="serial" defaultValue={equipment?.serial ?? ""} />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <Select value={status} onValueChange={(v) => setStatus(v as any)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="in_use">In use</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="lost">Lost</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" defaultValue={equipment?.notes ?? ""} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
