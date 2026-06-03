"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { waLink } from "@/lib/whatsapp";
import { toast } from "sonner";
import { MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { upsertStaff, deleteStaff } from "./actions";
import type { Staff } from "@/lib/types/db";

const ROLES = ["photographer", "videographer", "editor", "engineer", "assistant", "manager"];

export default function StaffView({ staff }: { staff: Staff[] }) {
  const [editing, setEditing] = useState<Staff | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const res = await upsertStaff(formData);
      if (res.error) toast.error(res.error);
      else { toast.success("Saved"); setEditing(null); setCreating(false); }
    });
  }
  function remove(id: string) {
    if (!confirm("Delete this staff member?")) return;
    startTransition(async () => {
      const res = await deleteStaff(id);
      if (res.error) toast.error(res.error); else toast.success("Deleted");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New staff</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New staff</DialogTitle></DialogHeader>
            <StaffForm onSave={save} pending={pending} />
          </DialogContent>
        </Dialog>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Active</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No staff yet.</TableCell></TableRow>}
            {staff.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.full_name}</TableCell>
                <TableCell><Badge variant="secondary">{s.role}</Badge></TableCell>
                <TableCell>{s.phone}</TableCell>
                <TableCell>{s.email}</TableCell>
                <TableCell>{s.active ? "Yes" : "No"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {s.phone && (
                      <a href={waLink(s.phone)} target="_blank" rel="noopener noreferrer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border hover:bg-secondary" title="WhatsApp">
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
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
          <DialogHeader><DialogTitle>Edit staff</DialogTitle></DialogHeader>
          {editing && <StaffForm staff={editing} onSave={save} pending={pending} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StaffForm({ staff, onSave, pending }: { staff?: Staff; onSave: (fd: FormData) => void; pending: boolean }) {
  const [role, setRole] = useState(staff?.role ?? "photographer");
  return (
    <form action={onSave} className="space-y-3">
      {staff && <input type="hidden" name="id" value={staff.id} />}
      <input type="hidden" name="role" value={role} />
      <div>
        <Label htmlFor="full_name">Full name</Label>
        <Input id="full_name" name="full_name" required defaultValue={staff?.full_name} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={staff?.phone ?? ""} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={staff?.email ?? ""} />
        </div>
      </div>
      <div>
        <Label>Role</Label>
        <Select value={role} onValueChange={(v) => setRole(v as any)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="active" name="active" defaultChecked={staff?.active ?? true} className="h-4 w-4" />
        <Label htmlFor="active">Active</Label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
