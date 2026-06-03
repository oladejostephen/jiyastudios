"use client";

import { Fragment, useMemo, useState } from "react";
import { addDays, format, isSameDay, parseISO, startOfDay } from "date-fns";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

interface BookingRow {
  id: string;
  start_at: string;
  end_at: string;
  status: string;
  notes: string | null;
  client?: { full_name: string; phone: string };
  service?: { name: string };
  room?: { name: string; type: string };
}

const HOURS = Array.from({ length: 12 }, (_, i) => 9 + i); // 9 - 20

const roomColor: Record<string, string> = {
  photography: "bg-blue-100 border-blue-300 text-blue-900",
  podcast: "bg-purple-100 border-purple-300 text-purple-900",
  content: "bg-amber-100 border-amber-300 text-amber-900",
};

export default function CalendarView({
  weekStart,
  bookings,
}: {
  weekStart: string;
  bookings: BookingRow[];
  rooms: { id: string; name: string; type: string }[];
}) {
  const router = useRouter();
  const start = parseISO(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const [active, setActive] = useState<BookingRow | null>(null);

  const byDay = useMemo(() => {
    const m: Record<string, BookingRow[]> = {};
    for (const d of days) m[format(d, "yyyy-MM-dd")] = [];
    for (const b of bookings) {
      const key = format(new Date(b.start_at), "yyyy-MM-dd");
      if (m[key]) m[key].push(b);
    }
    return m;
  }, [bookings, days]);

  function nav(dir: number) {
    const next = addDays(start, dir * 7);
    router.push(`/admin/calendar?week=${format(next, "yyyy-MM-dd")}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => nav(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.push("/admin/calendar")}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => nav(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {Object.entries(roomColor).map(([k, cls]) => (
            <span key={k} className={`rounded border px-2 py-0.5 capitalize ${cls}`}>{k}</span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <div className="grid min-w-[900px] grid-cols-[60px_repeat(7,1fr)]">
          <div className="border-b border-r bg-secondary/40"></div>
          {days.map((d) => (
            <div
              key={d.toISOString()}
              className={`border-b border-r p-2 text-center text-xs ${
                isSameDay(d, new Date()) ? "bg-accent/10 font-semibold" : ""
              }`}
            >
              <div>{format(d, "EEE")}</div>
              <div className="text-base font-medium">{format(d, "d MMM")}</div>
            </div>
          ))}

          {HOURS.map((h) => (
            <Fragment key={`h-${h}`}>
              <div className="border-b border-r p-1 text-right text-[11px] text-muted-foreground">
                {h}:00
              </div>
              {days.map((d) => {
                const dayKey = format(d, "yyyy-MM-dd");
                const hourStart = new Date(d);
                hourStart.setHours(h, 0, 0, 0);
                const hourEnd = new Date(d);
                hourEnd.setHours(h + 1, 0, 0, 0);
                const cellBookings = (byDay[dayKey] ?? []).filter((b) => {
                  const bs = new Date(b.start_at);
                  return bs >= hourStart && bs < hourEnd;
                });
                return (
                  <div key={`${dayKey}-${h}`} className="relative min-h-[56px] border-b border-r p-1">
                    {cellBookings.map((b) => {
                      const mins =
                        (new Date(b.end_at).getTime() - new Date(b.start_at).getTime()) / 60000;
                      const top = (new Date(b.start_at).getMinutes() / 60) * 56;
                      const height = (mins / 60) * 56;
                      const cls = roomColor[b.room?.type ?? ""] ?? "bg-secondary border-border";
                      return (
                        <button
                          key={b.id}
                          onClick={() => setActive(b)}
                          className={`absolute left-1 right-1 overflow-hidden rounded border px-1.5 py-0.5 text-left text-[11px] leading-tight ${cls}`}
                          style={{ top, height: Math.max(height, 24) }}
                        >
                          <div className="truncate font-medium">{b.client?.full_name}</div>
                          <div className="truncate opacity-70">{b.service?.name}</div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setActive(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-background p-5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-base font-semibold">{active.client?.full_name}</h3>
              <Badge variant="secondary">{active.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{active.service?.name}</p>
            <div className="mt-3 grid gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">When: </span>
                {format(new Date(active.start_at), "EEE, MMM d · h:mm a")} – {format(new Date(active.end_at), "h:mm a")}
              </div>
              <div>
                <span className="text-muted-foreground">Room: </span>
                {active.room?.name}
              </div>
              {active.client?.phone && (
                <div>
                  <span className="text-muted-foreground">Phone: </span>
                  {active.client.phone}
                </div>
              )}
              {active.notes && (
                <div>
                  <span className="text-muted-foreground">Notes: </span>
                  {active.notes}
                </div>
              )}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setActive(null)}>
                Close
              </Button>
              <Button asChild size="sm">
                <Link href={`/admin/bookings#${active.id}`}>Manage →</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
