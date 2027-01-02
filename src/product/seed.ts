import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { addDays, type Answer, fromClock, planWalk, type Profile, toClock } from "../engine/index.ts";
import { workday } from "../engine/workdays.ts";
import { record } from "../server/audit.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { addHome, addLetter, finishRepair, handOver, type Place, saveWalk, today } from "./homes.ts";
import type { RepairRow } from "./types.ts";

const base: Profile = {
  building: "house", bedrooms: 3, bathrooms: 1, levels: 2, yearBuilt: 1954, childUnder6: true, programme: "hcv", fuelBurning: true, fireplace: false, garage: "none", dryer: "electric", waterHeater: "gas",
  airConditioning: false, basement: true, callForAid: false, sprinklers: false, extinguisher: false, elevator: false, trashChute: false, fireEscape: false, fence: true, parkingLot: false, retainingWall: false, state: "PA",
};
const zone = "America/New_York";

/** Every sample picture is a drawing, and says so inside the picture. */
const picture = (name: string) => ({ name: `sample-${name}.jpg`, bytes: new Uint8Array(readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "src/product/sample", `${name}.jpg`))) });

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name and address is made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const ws: Place = { id, userId: null, userName: "Sample Owner", data, record: (...a) => record({ workspaceId: id, userId: null, userName: "Sample Owner" }, ...a) };
  const day = today(zone), now = Date.now();
  const home = (name: string, address: string, change: Partial<Profile>, inspectIn: number | null) =>
    addHome(ws, { name, address, profile: { ...base, ...change }, rules: "hud", zone, inspectionOn: inspectIn === null ? null : workday(addDays(day, inspectIn)) });
  const maple = home("Maple Street", "12 Example Maple Street, Sampleton, PA", {}, 9);
  const birch = home("Birch Court, unit 2", "40 Example Birch Court, Sampleton, PA", { building: "multi", bedrooms: 2, levels: 1, basement: false, yearBuilt: 1988, fence: false, waterHeater: "out-of-reach", fuelBurning: false }, null);
  home("Elm Avenue", "7 Example Elm Avenue, Sampleton, PA", { bedrooms: 2, yearBuilt: 2004, childUnder6: false }, 34);

  const found: Record<string, [string[], string, string?]> = {
    "bedroom-2/smoke-place": [["smoke.missing"], "Screw holes are there but no alarm.", "alarm"],
    "kitchen/outlets": [["elec.exposed@2"], "Bottom corner of the cover has broken off, left of the sink. The gap is wider than half an inch, and a wire shows behind it.", "outlet"],
    "kitchen/gfci": [["gfci.unprotected"], "Same outlet. No test button.", "outlet"],
    "systems/handrail": [["handrail.loose"], "Top bracket has pulled out.", "rail"],
    "systems/water-heater": [["heater.discharge"], "Pipe stops about two feet up.", "heater"],
    "bedroom-1/window": [["window.not-secure"], "Left window. The latch is snapped off.", "window"],
    "living/paint-lead": [["lead.inside-small"], "Window sill, about the size of a quarter.", undefined],
    "outside/yard-water": [["site.runoff"], "Leaves over the drain by the steps.", undefined],
  };
  const pictures = new Map<string, string>();
  for (const [key, [, , name]] of Object.entries(found)) if (name) pictures.set(key, randomUUID());
  const walkId = randomUUID(), at = new Date(now - 2 * 86400_000).toISOString();
  const answers = planWalk(JSON.parse(maple.profile) as Profile, addDays(day, -2)).flatMap((pl) => pl.checks.map((c): Answer => {
    const key = `${pl.id}/${c.id}`, f = found[key], pic = pictures.get(key);
    const cant = key === "outside/roof", gone = key === "bedroom-2/smoke-works";
    return { placeId: pl.id, checkId: c.id, state: f ? "problem" : cant ? "cant" : gone ? "none" : "ok", faults: f?.[0] ?? [], note: f?.[1] ?? (cant ? "Can't see the back slope from the ground." : ""), photos: pic ? [pic] : [], at, by: "Sample Owner" };
  }));
  const draft = { homeId: maple.id, walkedOn: addDays(day, -2), answers };
  saveWalk(ws, walkId, { ...draft, finished: false });
  for (const [key, photo] of pictures) {
    const f = await saveFile(id, null, picture(found[key]![2]!));
    data.insert("photo", { id: photo, home_id: maple.id, walk_id: walkId, file_id: f.id, created_by: "Sample Owner" });
  }
  saveWalk(ws, walkId, { ...draft, finished: true });
  const repairs = data.list<RepairRow>("repair", { where: { home_id: maple.id } });
  const by = (def: string) => repairs.find((r) => r.def === def)!;
  data.update("repair", by("elec.exposed").id, { cost_cents: 400 });
  data.update("repair", by("handrail.loose").id, { cost_cents: 6500 });
  const lock = by("window.not-secure"), after = await saveFile(id, null, picture("window-after"));
  data.insert("photo", { id: randomUUID(), home_id: maple.id, repair_id: lock.id, file_id: after.id, created_by: "Sample Owner" });
  finishRepair(ws, lock, true);
  handOver(ws, { name: "Sam the handyman", message: "Key is with the neighbor. Please send a photo of each one when it's done.", repairIds: [by("elec.exposed").id, by("handrail.loose").id] });

  // Told in working hours, and recently enough that the 24-hour repair is still open.
  const clock = toClock(new Date(now), "America/New_York"), hour = Number(clock.slice(11, 13));
  const told = hour >= 11 ? fromClock(`${day}T10:00`, "America/New_York") : fromClock(`${addDays(day, -1)}T16:30`, "America/New_York");
  addLetter(ws, birch, {
    notifiedAt: told, extendedTo: null,
    lines: [
      { text: "Hallway: smoke detector does not sound", def: "smoke.silent", severity: "life", trade: "electrician" },
      { text: "Bathroom: toilet loose at base", def: "toilet.loose", severity: "moderate", trade: "plumber" },
      { text: "Kitchen: range burner not heating", def: "cook.burner", severity: "moderate", trade: "handyman" },
    ],
  });
}
