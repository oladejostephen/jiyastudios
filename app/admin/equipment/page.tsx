import { createClient } from "@/lib/supabase/server";
import EquipmentView from "./equipment-view";

export default async function EquipmentPage() {
  const supabase = await createClient();
  const [{ data: equipment }, { data: openCheckouts }, { data: staff }, { data: recentCheckouts }] = await Promise.all([
    supabase.from("equipment").select("*").order("name"),
    supabase
      .from("equipment_checkouts")
      .select("*, staff:staff(full_name), booking:bookings(id, client:clients(full_name))")
      .is("checked_in_at", null),
    supabase.from("staff").select("id, full_name").eq("active", true).order("full_name"),
    supabase
      .from("equipment_checkouts")
      .select("*, equipment:equipment(name), staff:staff(full_name), booking:bookings(client:clients(full_name))")
      .order("checked_out_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Equipment</h1>
        <p className="text-sm text-muted-foreground">Cameras, lenses, mics. Track who has what.</p>
      </div>
      <EquipmentView
        equipment={(equipment ?? []) as any}
        openCheckouts={(openCheckouts ?? []) as any}
        staff={(staff ?? []) as any}
        recentCheckouts={(recentCheckouts ?? []) as any}
      />
    </div>
  );
}
