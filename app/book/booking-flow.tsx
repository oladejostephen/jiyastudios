"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { addDays, format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { money } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { generateSlots, fmtSlot } from "@/lib/availability";
import { createBooking } from "./actions";
import type { Room, Service } from "@/lib/types/db";
import { toast } from "sonner";
import { Camera, Mic, Sparkles, ChevronLeft } from "lucide-react";

type Step = "service" | "slot" | "details";

const icons = { photography: Camera, podcast: Mic, content: Sparkles } as const;

export default function BookingFlow({
  services,
  rooms,
  preselectedServiceId,
}: {
  services: Service[];
  rooms: Room[];
  preselectedServiceId?: string;
}) {
  const [step, setStep] = useState<Step>(preselectedServiceId ? "slot" : "service");
  const [serviceId, setServiceId] = useState<string | undefined>(preselectedServiceId);
  const [dateStr, setDateStr] = useState<string>(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [roomId, setRoomId] = useState<string | undefined>();
  const [slotIso, setSlotIso] = useState<string | undefined>();
  const [busy, setBusy] = useState<{ start: Date; end: Date; room_id: string }[]>([]);
  const [pending, startTransition] = useTransition();

  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const validRooms = useMemo(
    () => rooms.filter((r) => !service || r.type === service.room_type),
    [rooms, service],
  );

  // Auto-select first valid room
  useEffect(() => {
    if (validRooms.length && (!roomId || !validRooms.some((r) => r.id === roomId))) {
      setRoomId(validRooms[0].id);
    }
  }, [validRooms, roomId]);

  // Fetch busy slots when date or room changes
  useEffect(() => {
    if (!roomId || !dateStr) return;
    const supabase = createClient();
    const dayStart = new Date(dateStr + "T00:00:00").toISOString();
    const dayEnd = new Date(new Date(dateStr + "T00:00:00").getTime() + 24 * 60 * 60 * 1000).toISOString();
    supabase
      .from("bookings")
      .select("start_at, end_at, room_id, status")
      .eq("room_id", roomId)
      .gte("start_at", dayStart)
      .lt("start_at", dayEnd)
      .then(({ data }) => {
        const active = (data ?? []).filter((b) => b.status !== "cancelled");
        setBusy(
          active.map((b) => ({
            start: new Date(b.start_at),
            end: new Date(b.end_at),
            room_id: b.room_id,
          })),
        );
      });
  }, [roomId, dateStr]);

  const slots = useMemo(() => {
    if (!service || !roomId) return [];
    return generateSlots({
      date: new Date(dateStr + "T00:00:00"),
      durationMin: service.duration_minutes,
      roomId,
      busy,
    });
  }, [service, roomId, dateStr, busy]);

  function submit(formData: FormData) {
    if (!serviceId || !roomId || !slotIso) return;
    formData.set("service_id", serviceId);
    formData.set("room_id", roomId);
    formData.set("start_at", slotIso);
    startTransition(async () => {
      const res = await createBooking(formData);
      if (res && "error" in res) toast.error(res.error);
    });
  }

  return (
    <div className="space-y-6">
      <Stepper step={step} />

      {step === "service" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => {
            const Icon = icons[s.room_type];
            return (
              <button
                key={s.id}
                onClick={() => {
                  setServiceId(s.id);
                  setStep("slot");
                }}
                className="rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary"
              >
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-md bg-secondary">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="font-medium">{s.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">{s.duration_minutes} min</div>
                <div className="mt-2 text-sm">{money(s.price)}</div>
              </button>
            );
          })}
        </div>
      )}

      {step === "slot" && service && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span>{service.name}</span>
              <Badge variant="secondary">{money(service.price)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {validRooms.length > 1 && (
              <div>
                <Label>Room</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {validRooms.map((r) => (
                    <Button
                      key={r.id}
                      type="button"
                      size="sm"
                      variant={roomId === r.id ? "default" : "outline"}
                      onClick={() => setRoomId(r.id)}
                    >
                      {r.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                min={format(addDays(new Date(), 1), "yyyy-MM-dd")}
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="mt-2 max-w-xs"
              />
            </div>
            <div>
              <Label>Available times</Label>
              {slots.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No times available on this day. Try another date.
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {slots.map((d) => {
                    const iso = d.toISOString();
                    return (
                      <Button
                        key={iso}
                        type="button"
                        size="sm"
                        variant={slotIso === iso ? "default" : "outline"}
                        onClick={() => setSlotIso(iso)}
                      >
                        {fmtSlot(d)}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" size="sm" onClick={() => setStep("service")}>
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
              <Button disabled={!slotIso} onClick={() => setStep("details")}>
                Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "details" && service && slotIso && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your details</CardTitle>
            <div className="text-sm text-muted-foreground">
              {service.name} · {format(new Date(slotIso), "EEE, MMM d 'at' h:mm a")}
            </div>
          </CardHeader>
          <CardContent>
            <form action={submit} className="space-y-3">
              <div>
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" name="full_name" required minLength={2} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="phone">WhatsApp number</Label>
                  <Input id="phone" name="phone" required placeholder="0801 234 5678" />
                </div>
                <div>
                  <Label htmlFor="email">Email (optional)</Label>
                  <Input id="email" name="email" type="email" />
                </div>
              </div>
              <div>
                <Label htmlFor="instagram">Instagram handle (optional)</Label>
                <Input id="instagram" name="instagram" placeholder="@username" />
              </div>
              <div>
                <Label htmlFor="notes">Anything we should know? (optional)</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
              <div className="rounded-md border bg-secondary/50 p-3 text-sm">
                <div className="flex justify-between">
                  <span>Total</span>
                  <span className="font-medium">{money(service.price)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Deposit to confirm</span>
                  <span>{money(service.deposit_amount)}</span>
                </div>
              </div>
              <div className="flex justify-between pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep("slot")}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </Button>
                <Button type="submit" disabled={pending} variant="accent">
                  {pending ? "Submitting…" : "Request booking"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                We'll reach out on WhatsApp with deposit instructions to confirm.
              </p>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps: Step[] = ["service", "slot", "details"];
  const labels: Record<Step, string> = { service: "Service", slot: "Date & time", details: "Your details" };
  const idx = steps.indexOf(step);
  return (
    <ol className="flex items-center gap-2 text-xs">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] ${
              i <= idx ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {i + 1}
          </span>
          <span className={i === idx ? "font-medium" : "text-muted-foreground"}>{labels[s]}</span>
          {i < steps.length - 1 && <span className="mx-1 text-muted-foreground">·</span>}
        </li>
      ))}
    </ol>
  );
}
