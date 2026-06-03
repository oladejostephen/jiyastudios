import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { money, dateTime } from "@/lib/format";
import { CheckCircle2 } from "lucide-react";

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  let booking: any = null;
  if (sp.id) {
    const { data } = await supabase
      .from("bookings")
      .select("*, service:services(*), client:clients(*), room:rooms(*)")
      .eq("id", sp.id)
      .single();
    booking = data;
  }

  return (
    <main className="min-h-screen">
      <header className="border-b">
        <div className="container flex h-16 items-center">
          <Link href="/" className="font-semibold tracking-tight">
            {process.env.NEXT_PUBLIC_STUDIO_NAME || "Jiha Studios"}
          </Link>
        </div>
      </header>
      <section className="container max-w-xl py-16">
        <Card>
          <CardHeader className="items-center text-center">
            <CheckCircle2 className="mb-2 h-10 w-10 text-emerald-600" />
            <CardTitle>Booking received!</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            {booking ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Service: </span>
                  <span className="font-medium">{booking.service?.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">When: </span>
                  <span className="font-medium">{dateTime(booking.start_at)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Room: </span>
                  <span className="font-medium">{booking.room?.name}</span>
                </div>
                <div className="rounded-md border bg-secondary/50 p-3">
                  <div>Pay deposit of <strong>{money(booking.deposit_amount)}</strong> to confirm.</div>
                  <div className="mt-1 text-muted-foreground">We'll WhatsApp you payment details shortly.</div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Your booking has been received.</p>
            )}
            <div className="mt-6">
              <Button asChild>
                <Link href="/">Back to home</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
