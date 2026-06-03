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
import { money } from "@/lib/format";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { upsertService, deleteService } from "./actions";
import type { Service } from "@/lib/types/db";

export default function ServicesView({ services }: { services: Service[] }) {
  const [editing, setEditing] = useState<Service | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertService(formData);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Saved");
        setEditing(null);
        setCreating(false);
      }
    });
  }

  function remove(id: string) {
    if (!confirm("Delete this service?")) return;
    startTransition(async () => {
      const res = await deleteService(id);
      if (res.error) toast.error(res.error);
      else toast.success("Deleted");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> New service</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New service</DialogTitle></DialogHeader>
            <ServiceForm onSave={save} pending={pending} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Deposit</TableHead>
              <TableHead>Active</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.length === 0 && (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No services yet.</TableCell></TableRow>
            )}
            {services.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <div className="font-medium">{s.name}</div>
                  {s.description && <div className="text-xs text-muted-foreground">{s.description}</div>}
                </TableCell>
                <TableCell><Badge variant="secondary">{s.room_type}</Badge></TableCell>
                <TableCell>{s.duration_minutes} min</TableCell>
                <TableCell>{money(s.price)}</TableCell>
                <TableCell>{money(s.deposit_amount)}</TableCell>
                <TableCell>{s.active ? "Yes" : "No"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(s.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit service</DialogTitle></DialogHeader>
          {editing && <ServiceForm service={editing} onSave={save} pending={pending} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ServiceForm({ service, onSave, pending }: { service?: Service; onSave: (fd: FormData) => void; pending: boolean }) {
  const [roomType, setRoomType] = useState(service?.room_type ?? "photography");
  return (
    <form action={onSave} className="space-y-3">
      {service && <input type="hidden" name="id" value={service.id} />}
      <input type="hidden" name="room_type" value={roomType} />
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={service?.name} />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={service?.description ?? ""} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Type</Label>
          <Select value={roomType} onValueChange={(v) => setRoomType(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="photography">Photography</SelectItem>
              <SelectItem value="podcast">Podcast</SelectItem>
              <SelectItem value="content">Content</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="duration_minutes">Duration (min)</Label>
          <Input id="duration_minutes" name="duration_minutes" type="number" min={15} step={15} required defaultValue={service?.duration_minutes ?? 60} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="price">Price (₦)</Label>
          <Input id="price" name="price" type="number" min={0} required defaultValue={service?.price} />
        </div>
        <div>
          <Label htmlFor="deposit_amount">Deposit (₦)</Label>
          <Input id="deposit_amount" name="deposit_amount" type="number" min={0} defaultValue={service?.deposit_amount ?? 0} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="sort_order">Sort order</Label>
          <Input id="sort_order" name="sort_order" type="number" defaultValue={service?.sort_order ?? 0} />
        </div>
        <div className="flex items-end gap-2">
          <input type="checkbox" id="active" name="active" defaultChecked={service?.active ?? true} className="h-4 w-4" />
          <Label htmlFor="active">Active (shown on booking page)</Label>
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
