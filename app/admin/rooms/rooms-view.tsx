"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money } from "@/lib/format";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { upsertRoom, deleteRoom } from "./actions";
import type { Room } from "@/lib/types/db";

export default function RoomsView({ rooms }: { rooms: Room[] }) {
  const [editing, setEditing] = useState<Room | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertRoom(formData);
      if (res.error) toast.error(res.error);
      else { toast.success("Saved"); setEditing(null); setCreating(false); }
    });
  }
  function remove(id: string) {
    if (!confirm("Delete this room?")) return;
    startTransition(async () => {
      const res = await deleteRoom(id);
      if (res.error) toast.error(res.error); else toast.success("Deleted");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New room</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New room</DialogTitle></DialogHeader>
            <RoomForm onSave={save} pending={pending} />
          </DialogContent>
        </Dialog>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Hourly rate</TableHead>
              <TableHead>Active</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No rooms yet.</TableCell></TableRow>}
            {rooms.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell><Badge variant="secondary">{r.type}</Badge></TableCell>
                <TableCell>{r.capacity}</TableCell>
                <TableCell>{r.hourly_rate ? money(r.hourly_rate) : "—"}</TableCell>
                <TableCell>{r.active ? "Yes" : "No"}</TableCell>
                <TableCell className="text-right">
                  <Button size="icon" variant="ghost" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(r.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit room</DialogTitle></DialogHeader>
          {editing && <RoomForm room={editing} onSave={save} pending={pending} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoomForm({ room, onSave, pending }: { room?: Room; onSave: (fd: FormData) => void; pending: boolean }) {
  const [type, setType] = useState(room?.type ?? "photography");
  return (
    <form action={onSave} className="space-y-3">
      {room && <input type="hidden" name="id" value={room.id} />}
      <input type="hidden" name="type" value={type} />
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={room?.name} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label>Type</Label>
          <Select value={type} onValueChange={(v) => setType(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="photography">Photography</SelectItem>
              <SelectItem value="podcast">Podcast</SelectItem>
              <SelectItem value="content">Content</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="capacity">Capacity</Label>
          <Input id="capacity" name="capacity" type="number" min={1} defaultValue={room?.capacity ?? 1} />
        </div>
        <div>
          <Label htmlFor="hourly_rate">Hourly rate (₦)</Label>
          <Input id="hourly_rate" name="hourly_rate" type="number" min={0} defaultValue={room?.hourly_rate ?? ""} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="active" name="active" defaultChecked={room?.active ?? true} className="h-4 w-4" />
        <Label htmlFor="active">Active</Label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
