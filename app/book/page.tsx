import { createClient } from "@/lib/supabase/server";
import BookingFlow from "./booking-flow";
import type { Room, Service } from "@/lib/types/db";
import Link from "next/link";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [{ data: services }, { data: rooms }] = await Promise.all([
    supabase.from("services").select("*").eq("active", true).order("sort_order"),
    supabase.from("rooms").select("*").eq("active", true),
  ]);

  return (
    <main className="min-h-screen">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            {process.env.NEXT_PUBLIC_STUDIO_NAME || "Jiha Studios"}
          </Link>
          <Link href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back
          </Link>
        </div>
      </header>
      <section className="container max-w-3xl py-10">
        <BookingFlow
          services={(services ?? []) as Service[]}
          rooms={(rooms ?? []) as Room[]}
          preselectedServiceId={sp.service}
        />
      </section>
    </main>
  );
}
