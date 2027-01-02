import { afterEach, expect, test, vi } from "vitest";
import { isWorkday } from "@/engine/workdays";
import { answersOf, repairViews } from "@/product/homes";
import { reportOf } from "@/product/found";
import { seedSample } from "@/product/seed";
import type { HomeRow, WalkRow } from "@/product/types";
import { scoped } from "@/server/scoped";
import { signUp } from "./helpers";
import { addHome, allFine, answer, oneBad, putWalk, rows, uuid } from "./made";

afterEach(() => { vi.useRealTimers(); });

test.each(["2027-01-01T18:00:00Z", "2027-01-05T18:00:00Z", "2027-01-20T18:00:00Z", "2027-02-01T18:00:00Z", "2027-03-01T18:00:00Z"])("the sample opened on %s holds together", async (now) => {
  const p = await signUp(), data = scoped(p.ws);
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  await seedSample({ id: p.ws, data });
  const homes = data.list<HomeRow>("home"), walk = data.list<WalkRow>("walk")[0]!, maple = data.get<HomeRow>("home", walk.home_id);
  for (const h of homes) if (h.inspection_on) { expect(h.inspection_on > now.slice(0, 10)).toBe(true); expect(isWorkday(h.inspection_on), h.inspection_on).toBe(true); }
  const r = reportOf(data, maple, walk), notes = r.open.filter((f) => !f.likelyFail);
  expect([r.open.length, notes.length, r.repaired.length]).toEqual([7, 1, 1]);
  const all = repairViews(data).filter((x) => !x.done);
  expect([all.length, all.filter((x) => x.cost === null).length, all.reduce((n, x) => n + (x.cost ?? 0), 0)]).toEqual([10, 8, 6900]);
  const outlet = all.find((x) => /cover/i.test(x.title))!;
  expect(outlet).toMatchObject({ item: "Electrical - Conductor, Outlet, and Switch", severity: "life", cost: 400 });
  expect(outlet.places[0]!.note).toBe("Bottom corner of the cover has broken off, left of the sink. The gap is wider than half an inch, and a wire shows behind it.");
  expect(all.find((x) => /paint/i.test(x.title))!.places[0]!.note).toBe("Window sill, about the size of a quarter.");
  // No alarm there, so nobody can have heard it.
  expect(answersOf(walk).find((a) => a.placeId === "bedroom-2" && a.checkId === "smoke-works")!.state).toBe("none");
});

test("a walk saved with a reworded answer keeps its words, tag and repair, and the new answer is another item", async () => {
  const p = await signUp(), home = await addHome(p), old = uuid();
  await putWalk(p, old, home, oneBad(), true);
  const data = scoped(p.ws), read = (id: string) => reportOf(data, data.get<HomeRow>("home", home), data.get<WalkRow>("walk", id)).open.map((f) => [f.say, f.def, f.severity]);
  expect(read(old)).toEqual([["An outlet, switch or its cover is broken", "elec.damaged", "life"]]);
  const next = uuid(), later = "2026-12-02T15:00:00.000Z";
  expect((await putWalk(p, next, home, allFine({ at: later }).map((a) => (a.placeId === "kitchen" && a.checkId === "outlets" ? answer("kitchen", "outlets", { at: later, state: "problem", faults: ["elec.exposed@2"] }) : a)), true)).status).toBe(200);
  expect(read(next)).toEqual([["Cover is missing or broken, or a wire shows", "elec.exposed", "life"]]);
  // The first report still reads as it did, and its repair isn't called fine.
  expect(read(old)).toEqual([["An outlet, switch or its cover is broken", "elec.damaged", "life"]]);
  expect((await rows(p, "repair")).map((r) => [r.def, r.status]).sort()).toEqual([["elec.damaged", "open"], ["elec.exposed", "open"]]);
  expect((await putWalk(p, uuid(), home, [answer("kitchen", "outlets", { state: "problem", faults: ["elec.nonsense@2"] })])).status).toBe(400);
});
