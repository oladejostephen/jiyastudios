import { createClient } from "@/lib/supabase/server";
import StaffView from "./staff-view";

export default async function StaffPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("staff").select("*").order("full_name");
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Staff</h1>
        <p className="text-sm text-muted-foreground">Photographers, editors, engineers and anyone else.</p>
      </div>
      <StaffView staff={(data ?? []) as any} />
    </div>
  );
}
