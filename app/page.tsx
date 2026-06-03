import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "@/lib/format";
import { Camera, Mic, Sparkles } from "lucide-react";
import type { Service } from "@/lib/types/db";

const studioName = process.env.NEXT_PUBLIC_STUDIO_NAME || "Jiha Studios";

const icons = {
  photography: Camera,
  podcast: Mic,
  content: Sparkles,
};

export default async function Home() {
  const supabase = await createClient();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("active", true)
    .order("sort_order");

  return (
    <main>
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <div className="font-semibold tracking-tight">{studioName}</div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/book" className="hover:underline">Book a session</Link>
            <Link href="/login" className="text-muted-foreground hover:underline">Staff login</Link>
          </nav>
        </div>
      </header>

      <section className="container py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Photography. Podcasts. Content.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Book a session at {studioName} in Ibadan in under two minutes.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button asChild size="lg" variant="accent">
              <Link href="/book">Book a session</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#services">See services</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="services" className="container pb-20">
        <h2 className="mb-6 text-2xl font-semibold">Services</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(services as Service[] | null)?.map((s) => {
            const Icon = icons[s.room_type];
            return (
              <Card key={s.id}>
                <CardHeader>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-md bg-secondary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{s.name}</CardTitle>
                  <CardDescription>{s.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-end justify-between">
                  <div>
                    <div className="text-xl font-semibold">{money(s.price)}</div>
                    <div className="text-xs text-muted-foreground">{s.duration_minutes} min · deposit {money(s.deposit_amount)}</div>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/book?service=${s.id}`}>Book</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
          {(!services || services.length === 0) && (
            <div className="col-span-full rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              No services yet. Sign in as admin to add some.
            </div>
          )}
        </div>
      </section>

      <footer className="border-t">
        <div className="container flex h-16 items-center justify-between text-sm text-muted-foreground">
          <div>© {new Date().getFullYear()} {studioName}</div>
          <Link href="/login" className="hover:underline">Staff login</Link>
        </div>
      </footer>
    </main>
  );
}
