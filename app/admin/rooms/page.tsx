import { createClient } from "@/lib/supabase/server";
import RoomsView from "./rooms-view";

export default async function RoomsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("rooms").select("*").order("name");
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Rooms</h1>
        <p className="text-sm text-muted-foreground">Physical spaces clients can book.</p>
      </div>
      <RoomsView rooms={(data ?? []) as any} />
    </div>
  );
}
