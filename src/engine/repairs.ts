// One job per repair, grouped by who does it, so the list can be handed over as it is.
import type { Finding, Severity, Trade } from "./types.ts";
import { RANK } from "./judge.ts";

export const TRADES: Record<Trade, string> = {
  you: "You can do this", handyman: "Handyman", electrician: "Electrician", plumber: "Plumber", heating: "Heating contractor",
  pest: "Pest control", lead: "Lead-safe painter", contractor: "Contractor", fire: "Fire equipment company", elevator: "Elevator company",
};

export type Repair = {
  /** Stable for the same problem in the same place, so progress survives a second walk. */
  key: string;
  def: string; item: string; title: string; fix: string; trade: Trade; severity: Severity; likelyFail: boolean;
  places: { id: string; name: string; note: string; photos: string[] }[];
};

/** Findings with the same key are one job. */
export const keyOf = (f: Pick<Finding, "def" | "trade" | "severity" | "area">) => `${f.def}|${f.trade}|${f.severity}|${f.area}`;

/** The same repair in several rooms becomes one job with a list of rooms. */
export function repairsFrom(findings: Finding[]): Repair[] {
  const jobs = new Map<string, Repair>();
  for (const f of findings) {
    const key = keyOf(f);
    const job = jobs.get(key) ?? { key, def: f.def, item: f.item, title: f.say, fix: f.fix, trade: f.trade, severity: f.severity, likelyFail: f.likelyFail, places: [] };
    // Two questions in one room can lead to the same repair.
    const seen = job.places.find((p) => p.id === f.placeId);
    if (seen) {
      seen.photos = [...new Set([...seen.photos, ...f.photos])];
      if (f.note && !seen.note.includes(f.note)) seen.note = [seen.note, f.note].filter(Boolean).join(" ");
    } else job.places.push({ id: f.placeId, name: f.placeName, note: f.note, photos: [...f.photos] });
    jobs.set(key, job);
  }
  return [...jobs.values()].sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.trade.localeCompare(b.trade) || a.title.localeCompare(b.title));
}

export function byTrade(repairs: Repair[]): { trade: Trade; name: string; repairs: Repair[] }[] {
  const groups = new Map<Trade, Repair[]>();
  for (const r of repairs) groups.set(r.trade, [...(groups.get(r.trade) ?? []), r]);
  return [...groups].map(([trade, list]) => ({ trade, name: TRADES[trade], repairs: list }))
    .sort((a, b) => RANK[a.repairs[0]!.severity] - RANK[b.repairs[0]!.severity] || a.name.localeCompare(b.name));
}

/** Whole cents. Only sums numbers the landlord typed in. Reports how many jobs have no number. */
export function costs(list: { cents: number | null }[]): { cents: number; missing: number } {
  return { cents: list.reduce((n, r) => n + (r.cents ?? 0), 0), missing: list.filter((r) => r.cents === null).length };
}
