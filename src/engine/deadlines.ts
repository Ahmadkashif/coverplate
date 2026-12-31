// Repair deadlines after a failed inspection, from 24 CFR 982.404. The housing authority's letter always wins.
import type { Severity } from "./types.ts";
import { rulesFor } from "./plan.ts";

export type Deadline = {
  /** Null when the item is only a note. */
  due: string | null;
  kind: "24-hours" | "30-days" | "extended" | "note";
  overdue: boolean;
  /** Hours left, rounded down. Negative when late. */
  hoursLeft: number | null;
};

const HOUR = 3_600_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar date, YYYY-MM-DD, at an instant in a named time zone. */
export function localDate(at: Date, zone: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** The last instant of a calendar date in a zone. Works on the two days a year when clocks change. */
export function endOfDay(date: string, zone: string): Date {
  const next = addDays(date, 1);
  // Midnight in the zone lies within 15 hours of midnight UTC. Search by minute halves for the change of date.
  let lo = Date.parse(`${next}T00:00:00Z`) - 15 * HOUR, hi = lo + 30 * HOUR;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (localDate(new Date(mid), zone) >= next) hi = mid; else lo = mid; }
  return new Date(hi - 1);
}

/**
 * @param notified when the owner was told, as an instant
 * @param extendedTo a later date the authority approved in writing, for items that are not life-threatening
 */
export function deadline(severity: Severity, notified: string, zone: string, now: Date, extendedTo?: string | null): Deadline {
  const start = new Date(notified);
  if (Number.isNaN(start.getTime())) throw new Error("The date and time you were told is not valid.");
  if (severity === "low") return { due: null, kind: "note", overdue: false, hoursLeft: null };
  let due: Date, kind: Deadline["kind"];
  if (severity === "life") { due = new Date(start.getTime() + 24 * HOUR); kind = "24-hours"; }
  else {
    const usual = addDays(localDate(start, zone), 30);
    const extended = extendedTo && extendedTo > usual ? extendedTo : null;
    due = endOfDay(extended ?? usual, zone); kind = extended ? "extended" : "30-days";
  }
  const left = due.getTime() - now.getTime();
  return { due: due.toISOString(), kind, overdue: left < 0, hoursLeft: Math.floor(left / HOUR) };
}

/** When rent payments could stop if the repair is late. Null when the authority's document gives no date. */
export function paymentStops(due: string, zone: string, localId: string): string | null {
  if (rulesFor(localId).stop !== "first-of-next-month") return null;
  const [y, m] = localDate(new Date(due), zone).split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`;
}

/** Turns a clock reading in a zone, "2027-02-10T14:30", into an instant. A time skipped by the clock change moves on an hour. */
export function fromClock(local: string, zone: string): string {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(local);
  if (!m) throw new Error("That date and time is not valid.");
  const want = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!);
  const offset = (t: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t)).map((x) => [x.type, x.value])); return Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!) - t; };
  let at = want - offset(want);
  at = want - offset(at);
  return new Date(at).toISOString();
}
/** The clock reading in a zone, in the form a date and time field needs. */
export function toClock(at: Date | string, zone: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
