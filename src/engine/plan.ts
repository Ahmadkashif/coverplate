// Turns a home's description into the places to visit and the questions to ask in each.
import type { Check, Fault, Place, Profile } from "./types.ts";
import { checks } from "./data/checks.ts";
import { deficiencies } from "./data/deficiencies.ts";
import { localRules, type LocalRules } from "./data/local.ts";

export function rulesFor(id: string): LocalRules {
  return localRules.find((r) => r.id === id) ?? localRules[0]!;
}

const known = new Set(deficiencies.map((d) => d.id));

/** In walking order: outside first, then in through the door, then room by room. */
export function placesFor(p: Profile): Place[] {
  const out: Place[] = [
    { id: "outside", kind: "outside", name: "Outside", area: "outside" },
  ];
  if (p.building === "multi") out.push({ id: "shared", kind: "shared", name: "Shared halls and stairs", area: "inside" });
  out.push(
    { id: "arrival", kind: "arrival", name: "Entry door", area: "unit" },
    { id: "living", kind: "living", name: "Living room", area: "unit" },
    { id: "kitchen", kind: "kitchen", name: "Kitchen", area: "unit" },
  );
  const levels = Math.max(1, Math.min(5, p.levels));
  for (let i = 1; i <= levels; i++) {
    out.push({ id: `hall-${i}`, kind: "hall", name: levels === 1 ? "Hallway" : `Hallway and stairs, level ${i}`, area: "unit" });
  }
  for (let i = 1; i <= Math.min(8, p.bedrooms); i++) out.push({ id: `bedroom-${i}`, kind: "bedroom", name: p.bedrooms === 1 ? "Bedroom" : `Bedroom ${i}`, area: "unit" });
  for (let i = 1; i <= Math.max(1, Math.min(6, p.bathrooms)); i++) out.push({ id: `bathroom-${i}`, kind: "bathroom", name: p.bathrooms <= 1 ? "Bathroom" : `Bathroom ${i}`, area: "unit" });
  out.push(
    { id: "laundry", kind: "laundry", name: "Laundry", area: "unit" },
    { id: "systems", kind: "systems", name: p.basement ? "Basement and utilities" : "Panel, heater and utilities", area: "unit" },
  );
  if (p.garage !== "none") out.push({ id: "garage", kind: "garage", name: "Garage", area: p.garage === "attached" ? "unit" : "outside" });
  return out;
}

export const faultKey = (f: Pick<Fault, "def" | "key">) => f.key ?? f.def;

/** `faults` are the answers on offer. `every` also has the retired ones, to read answers saved before they were reworded. */
export type PlannedCheck = Omit<Check, "faults" | "when" | "how" | "source"> & { faults: Fault[]; every: Fault[]; how: string; sources: string[] };
export type PlannedPlace = Place & { checks: PlannedCheck[] };

/** Only the questions that apply to this home, on this date, under this authority's rules. */
export function planWalk(p: Profile, date: string, localId = "hud"): PlannedPlace[] {
  const local = rulesFor(localId);
  const added = new Set(local.adds.map((d) => d.id));
  const all = new Map([...deficiencies, ...local.adds].map((d) => [d.id, d]));
  return placesFor(p)
    .map((place) => ({
      ...place,
      checks: checks
        .filter((c) => c.places.includes(place.kind) && (!c.when || c.when(p, place)))
        .map(({ when: _when, how, source, ...c }) => ({
          ...c,
          how: typeof how === "function" ? how(p) : how,
          sources: typeof source === "function" ? source(p) : [source ?? []].flat(),
          every: c.faults.filter((f) => (known.has(f.def) || added.has(f.def))
            && (!f.when || f.when(p, place, date))
            && all.get(f.def)!.severity[place.area] !== undefined),
        }))
        .map((c) => ({ ...c, faults: c.every.filter((f) => !f.retired) }))
        .filter((c) => c.faults.length > 0),
    }))
    .filter((place) => place.checks.length > 0);
}

export const answerKey = (placeId: string, checkId: string) => `${placeId}/${checkId}`;
