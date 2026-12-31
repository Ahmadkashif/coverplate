import { addDays, type Answer, planWalk, type Profile } from "@/engine/index";
import type { Person } from "./helpers";
import { readFileSync } from "node:fs";

export const jpg = new Uint8Array(readFileSync("src/product/sample/outlet.jpg"));
export const profile: Profile = {
  building: "house", bedrooms: 1, bathrooms: 1, levels: 1, yearBuilt: 1990, childUnder6: false, programme: "hcv", fuelBurning: false, fireplace: false, garage: "none", dryer: "none", waterHeater: "electric",
  airConditioning: false, basement: false, callForAid: false, sprinklers: false, extinguisher: false, elevator: false, trashChute: false, fireEscape: false, fence: false, parkingLot: false, retainingWall: false, state: "OH",
};
export const home = (x: object = {}) => ({ name: "Maple", address: "1 Example Street", profile, rules: "hud", zone: "America/New_York", inspectionOn: null, ...x });
export const addHome = async (p: Person, x: object = {}) => (await p.ok("POST", "/api/homes", home(x))).home.id as string;
export const day = "2026-12-01";
export const answer = (placeId: string, checkId: string, x: Partial<Answer> = {}): Answer => ({ placeId, checkId, state: "ok", faults: [], note: "", photos: [], at: "2026-12-01T15:00:00.000Z", by: "Walker", ...x });
export const allFine = (x: Partial<Answer> = {}) => planWalk(profile, day, "hud").flatMap((pl) => pl.checks.map((c) => answer(pl.id, c.id, x)));
/** Every question fine but the kitchen outlet. */
export const oneBad = (photos: string[] = []) => allFine().map((a) => (a.placeId === "kitchen" && a.checkId === "outlets" ? { ...a, state: "problem" as const, faults: ["elec.damaged"], note: "By the sink", photos } : a));
export const uuid = () => crypto.randomUUID();
export const putWalk = (p: Person, id: string, homeId: string, answers: Answer[], finished = false) => p.call("PUT", `/api/walks/${id}`, { homeId, walkedOn: day, answers, finished });
export const photoForm = (x: Record<string, string> = {}, data: BlobPart = jpg) => { const f = new FormData(); for (const [k, v] of Object.entries(x)) f.set(k, v); f.set("file", new File([data], "photo.jpg")); return f; };
/** A home with a finished walk, one photo and one repair. */
export async function walked(p: Person, name = "Maple") {
  const homeId = await addHome(p, { name }), walkId = uuid(), photoId = uuid();
  await putWalk(p, walkId, homeId, oneBad([photoId]));
  await p.ok("POST", `/api/walks/${walkId}/photos`, photoForm({ id: photoId }));
  await putWalk(p, walkId, homeId, oneBad([photoId]), true);
  return { homeId, walkId, photoId, repairId: (await rows(p, "repair")).find((r) => r.home_id === homeId)!.id as string };
}
export async function rows(p: Person, table: string): Promise<Record<string, any>[]> { const { db } = await import("@/server/db"); return db().prepare(`select * from "${table}" where workspace_id = ? order by created_at`).all(p.ws) as Record<string, any>[]; }
export const letter = (x: object = {}) => ({ notifiedAt: "2026-12-10T15:00:00.000Z", extendedTo: null, lines: [{ text: "Smoke detector missing", def: "smoke.missing", severity: "life", trade: "handyman" }, { text: "SECRET-A odd thing", def: null, severity: "moderate", trade: "contractor" }], ...x });
export { addDays };
