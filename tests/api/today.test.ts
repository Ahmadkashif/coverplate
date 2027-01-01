import { afterEach, expect, test, vi } from "vitest";
import { repairViews, today } from "@/product/homes";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { join, signUp } from "./helpers";
import { addHome, letter, rows, walked } from "./made";

afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-04-14"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-04-14"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-04-15"]])("%s: a helper's link and the export go by the workspace's day", async (zone, now, day, ends) => {
  at(now);
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone }); const { repairId } = await walked(p);
  const { link } = await p.ok("POST", "/api/handovers", { name: "Sam", message: "", repairIds: [repairId] });
  expect(link.ends).toBe(ends);
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(`export-${day}.zip`);
});

test("a home's day and its deadlines go by the home's own zone, whatever the workspace's is", async () => {
  at("2027-01-15T01:00:00Z");
  const p = await signUp(), home = await addHome(p, { zone: "America/Los_Angeles" });
  await p.ok("POST", `/api/homes/${home}/letters`, letter({ notifiedAt: "2027-01-14T18:00:00.000Z" })); await walked(p);
  const all = () => [today("America/Los_Angeles"), repairViews(scoped(p.ws)).map((r) => [r.id, r.zone, r.due, r.deadline, r.dates]), ["home", "walk", "letter", "repair", "photo"].map((t) => db().prepare(`select * from "${t}" where workspace_id = ?`).all(p.ws))], before = all();
  expect(before[0]).toBe("2027-01-14");
  for (const zone of ["Pacific/Honolulu", "Asia/Tokyo"]) { await p.ok("PUT", "/api/workspace/zone", { zone }); expect(all()).toEqual(before); }
});

test("a letter can't have come later than now, when it is added or changed", async () => {
  at("2027-01-15T01:00:00Z");
  const p = await signUp(), m = await join(p), home = await addHome(p), add = (notifiedAt: string) => m.call("POST", `/api/homes/${home}/letters`, letter({ notifiedAt }));
  const no = await add("2027-01-15T02:00:00.000Z"); expect([no.status, (await no.json()).error]).toEqual([400, expect.stringContaining("That time is in the future")]);
  expect((await add("2027-01-14T20:00:00-05:00")).status).toBe(200);
  const id = (await rows(p, "letter"))[0]!.id;
  expect((await m.call("PATCH", `/api/letters/${id}`, { notifiedAt: "2027-01-15T02:00:00.000Z" })).status).toBe(400);
  expect((await m.call("PATCH", `/api/letters/${id}`, { notifiedAt: "2027-01-14T12:00:00.000Z" })).status).toBe(200);
});
