// Words used in more than one place, so a page, the PDF and the phone always say the same thing.
import type { Result, Severity } from "../engine/index.ts";
import { product } from "../../product.config.ts";

export const SEVERITY: Record<Severity, { name: string; short: string; means: string; clock: string }> = {
  life: { name: "Life-threatening", short: "24 hours", means: "Fails the home. HUD gives 24 hours after the owner is told.", clock: "An inspector would give you 24 hours" },
  severe: { name: "Severe", short: "30 days", means: "Fails the home. Usually 30 days after the owner is told.", clock: "An inspector would usually give you 30 days" },
  moderate: { name: "Moderate", short: "30 days", means: "Fails the home. Usually 30 days after the owner is told.", clock: "An inspector would usually give you 30 days" },
  low: { name: "Note only", short: "Note", means: "Written down, but does not fail the home.", clock: "No deadline" },
};
export const DECIDES = "Your housing authority's inspector decides whether a home passes. This is your own check, not an inspection, and it can miss things.";

export function headline(r: Result): { title: string; text: string } {
  const n = r.findings.filter((f) => f.likelyFail).length;
  const left = r.open.length + r.cant.length;
  const rest = left ? ` ${left} ${left === 1 ? "question is" : "questions are"} still open or couldn't be checked.` : "";
  if (n) return { title: `${n} ${n === 1 ? "thing" : "things"} likely to fail this home`, text: `Repair ${n === 1 ? "it" : "them"} before the inspector comes.${rest}` };
  if (left) return { title: "This walk isn't finished", text: `Nothing likely to fail was found so far.${rest}` };
  if (r.findings.length) return { title: "Only notes were found", text: "You answered every question and found nothing that usually fails a home." };
  return { title: "You found nothing to repair", text: "You answered every question. The inspector may still see something you didn't." };
}
export const niceDate = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
export const niceTime = (at: string, zone: string) => new Date(at).toLocaleString("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const madeWith = `Made with ${product.name}`;
/** Map.groupBy, for phones that don't have it yet. */
export function groupBy<T, K>(list: T[], key: (x: T) => K): Map<K, T[]> { const m = new Map<K, T[]>(); for (const x of list) { const k = key(x), l = m.get(k); if (l) l.push(x); else m.set(k, [x]); } return m; }
