import { createClient } from "@/lib/supabase/server";
import ServicesView from "./services-view";

export default async function ServicesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("*").order("sort_order");
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Services</h1>
        <p className="text-sm text-muted-foreground">What you offer. Shown on the booking page.</p>
      </div>
      <ServicesView services={(data ?? []) as any} />
    </div>
  );
}
