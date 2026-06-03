import { addMinutes, format, isBefore, isSameDay, parseISO, setHours, setMinutes } from "date-fns";

export interface BusySlot {
  start: Date;
  end: Date;
  room_id: string;
}

export interface SlotOptions {
  date: Date;
  durationMin: number;
  openHour?: number;
  closeHour?: number;
  stepMin?: number;
  roomId: string;
  busy: BusySlot[];
}

// Generate candidate start times for a given day & room, excluding ones that overlap busy slots.
export function generateSlots({
  date,
  durationMin,
  openHour = 9,
  closeHour = 20,
  stepMin = 30,
  roomId,
  busy,
}: SlotOptions): Date[] {
  const day = setMinutes(setHours(date, openHour), 0);
  const close = setMinutes(setHours(date, closeHour), 0);
  const out: Date[] = [];
  let cur = day;
  const now = new Date();

  while (isBefore(addMinutes(cur, durationMin), close) || +addMinutes(cur, durationMin) === +close) {
    const end = addMinutes(cur, durationMin);
    const overlaps = busy.some(
      (b) =>
        b.room_id === roomId &&
        isSameDay(b.start, cur) &&
        b.start < end &&
        b.end > cur,
    );
    const inFuture = cur > now;
    if (!overlaps && inFuture) out.push(new Date(cur));
    cur = addMinutes(cur, stepMin);
  }
  return out;
}

export function fmtSlot(d: Date) {
  return format(d, "h:mm a");
}

export function isoDay(d: Date) {
  return format(d, "yyyy-MM-dd");
}

export function parseDay(s: string) {
  return parseISO(s + "T00:00:00");
}
