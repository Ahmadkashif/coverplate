// What the website shows is answered by the same rules as the product.
import { faultKey, judge, matchLine, planWalk, type Profile, type Severity, TRADES, usualSeverity } from "../engine/index.ts";
const home: Profile = { building: "house", bedrooms: 2, bathrooms: 1, levels: 1, yearBuilt: 1990, childUnder6: false, programme: "hcv", fuelBurning: false, fireplace: false, garage: "none", dryer: "none", waterHeater: "electric", airConditioning: false, basement: false, callForAid: false, sprinklers: false, extinguisher: false, elevator: false, trashChute: false, fireEscape: false, fence: false, parkingLot: false, retainingWall: false, state: "OH" };
const day = "2026-12-01";
export const questionCount = (change: Partial<Profile>) => planWalk({ ...home, ...change }, day, "hud").reduce((n, p) => n + p.checks.length, 0);

export type SpotFault = { say: string; severity: Severity; who: string; fix: string };
export type Spot = { id: string; name: string; room: string; ask: string; how: string; look: string; fault: SpotFault };

/** The faults drawn in the house on the home page. */
const drawn: { check: string; name: string; room: string; kind: string; fault: string; look: string }[] = [
  { check: "outlets", name: "Outlet", room: "Kitchen", kind: "kitchen", fault: "elec.exposed", look: "Look at the bottom corner of the cover." },
  { check: "smoke-place", name: "Smoke alarm", room: "Bedroom", kind: "bedroom", fault: "smoke.missing", look: "Look at the ceiling. Two screw holes, and no alarm." },
  { check: "window", name: "Window", room: "Bedroom", kind: "bedroom", fault: "window.damaged", look: "Look at the lower pane." },
  { check: "handrail", name: "Handrail", room: "Stairs", kind: "hall", fault: "handrail.loose", look: "Look at the bracket at the top." },
  { check: "water-heater", name: "Water heater", room: "Basement", kind: "systems", fault: "heater.discharge", look: "Look at where the thin pipe ends." },
];
export function houseSpots(): Spot[] {
  const house: Profile = { ...home, levels: 2, basement: true };
  const plan = planWalk(house, day, "hud");
  return drawn.map((d) => {
    const place = plan.find((p) => p.kind === d.kind && p.checks.some((c) => c.id === d.check))!, c = place.checks.find((x) => x.id === d.check)!;
    const f = c.faults.find((x) => x.def === d.fault)!;
    const x = judge(house, [{ placeId: place.id, checkId: c.id, state: "problem", faults: [faultKey(f)], note: "", photos: [], at: `${day}T12:00:00Z`, by: "" }], day, "hud").findings[0]!;
    return { id: d.check, name: d.name, room: d.room, ask: c.ask, how: c.how, look: d.look, fault: { say: f.say, severity: x.severity, who: TRADES[x.trade], fix: x.fix } };
  });
}

/** An example letter we wrote, matched by the real letter reader. */
export const letterLines = ["Hallway: smoke detector does not sound", "Kitchen - range burner not heating", "Bath: toilet loose at base"].map((line) => {
  const best = matchLine(line)[0]!;
  return { line, item: best.item, severity: usualSeverity(best.def) ?? ("moderate" as Severity) };
});
