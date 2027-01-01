import { PDFDocument } from "pdf-lib";
import { expect, test } from "vitest";
import { overview, repairViews } from "@/product/homes";
import { scoped } from "@/server/scoped";
import { join, signUp } from "./helpers";
import { addHome, allFine, answer, letter, oneBad, photoForm, putWalk, rows, uuid, walked } from "./made";

test("a finished walk becomes a repair with its place, note, photo and trade", async () => {
  const p = await signUp(), { repairId, photoId } = await walked(p);
  const all = await rows(p, "repair");
  expect(all).toHaveLength(1);
  expect(all[0]).toMatchObject({ id: repairId, def: "elec.damaged", severity: "life", status: "open" });
  expect(JSON.parse(all[0]!.places)).toEqual([{ id: "kitchen", name: "Kitchen", note: "By the sink", photos: [photoId] }]);
});

test("sending the same walk and photo again changes nothing", async () => {
  const p = await signUp(), { walkId, homeId, photoId } = await walked(p);
  const before = [await rows(p, "repair"), await rows(p, "photo"), await rows(p, "file")].map((x) => x.length);
  await p.ok("POST", `/api/walks/${walkId}/photos`, photoForm({ id: photoId }));
  expect((await putWalk(p, walkId, homeId, oneBad([photoId]), true)).status).toBe(200);
  expect([await rows(p, "repair"), await rows(p, "photo"), await rows(p, "file")].map((x) => x.length)).toEqual(before);
});

test("two phones on one walk: answers are joined, the later one wins, and the other is in the history", async () => {
  const p = await signUp(), m = await join(p), home = await addHome(p), walk = uuid();
  await putWalk(p, walk, home, [answer("kitchen", "outlets", { by: "Ann", at: "2026-12-01T15:00:00.000Z", state: "problem", faults: ["elec.damaged"] })]);
  await putWalk(m, walk, home, [answer("kitchen", "outlets", { by: "Bo", at: "2026-12-01T14:00:00.000Z" }), answer("kitchen", "gfci", { by: "Bo" })]);
  const got = (await p.ok("GET", `/api/walks/${walk}`)).walk.answers;
  expect(got.map((a: { checkId: string; by: string }) => [a.checkId, a.by]).sort()).toEqual([["gfci", "Bo"], ["outlets", "Ann"]]);
  const { db } = await import("@/server/db");
  expect(db().prepare("select before from audit where workspace_id = ? and action = 'answer.replaced'").all(p.ws)).toHaveLength(1);
});

test("a repair keeps its price, helper and done state when the walk is finished again", async () => {
  const p = await signUp(), { walkId, homeId, repairId, photoId } = await walked(p);
  await p.ok("PATCH", `/api/repairs/${repairId}`, { costCents: 1250, done: true });
  await putWalk(p, walkId, homeId, oneBad([photoId]), true);
  expect(await rows(p, "repair")).toMatchObject([{ id: repairId, cost_cents: 1250, status: "done" }]);
});

test("a second walk that finds it fine closes the repair, and one that finds it again keeps one", async () => {
  const p = await signUp(), { homeId, repairId } = await walked(p);
  await putWalk(p, uuid(), homeId, oneBad(), true);
  expect(await rows(p, "repair")).toHaveLength(1);
  await putWalk(p, uuid(), homeId, allFine(), true);
  expect(await rows(p, "repair")).toMatchObject([{ id: repairId, status: "done", done_by: expect.stringContaining("Fine on the walk") }]);
});

test("a half-finished second walk doesn't close repairs it never looked at", async () => {
  const p = await signUp(), { homeId } = await walked(p);
  await putWalk(p, uuid(), homeId, [answer("living", "outlets")], true);
  expect(await rows(p, "repair")).toMatchObject([{ status: "open" }]);
});

test("changing the answer to fine in the same walk takes the repair away, with a removed photo", async () => {
  const p = await signUp(), { homeId, walkId } = await walked(p);
  await putWalk(p, walkId, homeId, allFine({ at: "2026-12-01T16:00:00.000Z" }), true);
  expect([await rows(p, "repair"), await rows(p, "photo"), await rows(p, "file")]).toEqual([[], [], []]);
});

test("deleting a walk removes its photos and open repairs, but keeps finished work", async () => {
  const p = await signUp(), one = await walked(p), two = await walked(p, "Oak");
  await p.ok("PATCH", `/api/repairs/${two.repairId}`, { done: true });
  await p.ok("DELETE", `/api/walks/${one.walkId}`); await p.ok("DELETE", `/api/walks/${two.walkId}`);
  expect((await rows(p, "repair")).map((r) => r.id)).toEqual([two.repairId]);
  // The finished repair keeps its first photo, with the day of the walk. The open one's photo is gone.
  expect(await rows(p, "photo")).toMatchObject([{ id: two.photoId, walk_id: null, walked_on: "2026-12-01" }]);
  expect(await rows(p, "file")).toHaveLength(1);
  expect((await p.get(`/api/photos/${two.photoId}`)).status).toBe(200);
  const r = repairViews(scoped(p.ws))[0]!;
  expect([r.places[0]!.photos, r.dates[two.photoId], r.proof]).toEqual([[two.photoId], "Walk of December 1, 2026", [two.photoId]]);
  // It goes with the repair.
  await p.ok("DELETE", `/api/repairs/${two.repairId}`);
  expect([await rows(p, "photo"), await rows(p, "file")]).toEqual([[], []]);
});

test("a kept photo goes with its home, and a new walk that finds the problem again keeps it beside its own", async () => {
  const p = await signUp(), one = await walked(p), next = uuid(), photo = uuid();
  await p.ok("PATCH", `/api/repairs/${one.repairId}`, { done: true });
  await p.ok("DELETE", `/api/walks/${one.walkId}`);
  await p.ok("PATCH", `/api/repairs/${one.repairId}`, { done: false });
  await putWalk(p, next, one.homeId, oneBad([photo]));
  await p.ok("POST", `/api/walks/${next}/photos`, photoForm({ id: photo }));
  await putWalk(p, next, one.homeId, oneBad([photo]), true);
  expect(repairViews(scoped(p.ws)).map((r) => [r.id, r.places[0]!.photos])).toEqual([[one.repairId, [one.photoId, photo]]]);
  await p.ok("DELETE", `/api/homes/${one.homeId}`);
  expect([await rows(p, "photo"), await rows(p, "file")]).toEqual([[], []]);
});

test("deleting the later of two walks leaves no empty picture on an open repair", async () => {
  const p = await signUp(), one = await walked(p), next = uuid(), photo = uuid();
  await putWalk(p, next, one.homeId, oneBad([photo]));
  await p.ok("POST", `/api/walks/${next}/photos`, photoForm({ id: photo }));
  await putWalk(p, next, one.homeId, oneBad([photo]), true);
  await p.ok("DELETE", `/api/walks/${next}`);
  expect(repairViews(scoped(p.ws))[0]!.places[0]!.photos).toEqual([]);
});

test("deleting one of two walks keeps a repair the other walk also found", async () => {
  const p = await signUp(), { homeId, walkId, repairId } = await walked(p), second = uuid();
  await putWalk(p, second, homeId, oneBad(), true);
  await p.ok("DELETE", `/api/walks/${walkId}`);
  expect(await rows(p, "repair")).toMatchObject([{ id: repairId, walk_id: second, status: "open" }]);
});

test("of several walks on one day the one added last is the newest", async () => {
  const p = await signUp(), first = await walked(p), walks: { id: string; photo: string }[] = [];
  // Ten on one day, so that chance can't put the last one first. Only the last also found the living room.
  for (let i = 1; i <= 10; i++) {
    const id = uuid(), photo = uuid(), found = (photos: string[]) => oneBad(photos).map((a) => (a.checkId !== "outlets" ? a : a.placeId === "kitchen" ? { ...a, note: `Walk ${i}` } : a.placeId === "living" && i === 10 ? { ...a, state: "problem" as const, faults: ["elec.damaged"], note: "Behind the sofa" } : a));
    await putWalk(p, id, first.homeId, found([photo])); await p.ok("POST", `/api/walks/${id}/photos`, photoForm({ id: photo }));
    expect((await putWalk(p, id, first.homeId, found([photo]), true)).status).toBe(200); walks.push({ id, photo });
  }
  const last = walks[9]!, before = walks[8]!;
  expect(overview({ data: scoped(p.ws) })[0]!.lastWalk!.id).toBe(last.id);
  await p.ok("DELETE", `/api/walks/${first.walkId}`);
  expect(await rows(p, "repair")).toMatchObject([{ id: first.repairId, walk_id: last.id }]);
  const places = () => repairViews(scoped(p.ws))[0]!.places.map((x) => [x.id, x.note, x.photos]);
  expect(places()).toEqual(expect.arrayContaining([["kitchen", "Walk 10", [last.photo]], ["living", "Behind the sofa", []]])); expect(places()).toHaveLength(2);
  // Without the last one, the one added just before it takes over.
  await p.ok("DELETE", `/api/walks/${last.id}`);
  expect(places()).toEqual([["kitchen", "Walk 9", [before.photo]]]);
  // Finished work goes to the newest walk that saw it too.
  await p.ok("PATCH", `/api/repairs/${first.repairId}`, { done: true }); await p.ok("DELETE", `/api/walks/${before.id}`);
  expect(await rows(p, "repair")).toMatchObject([{ walk_id: walks[7]!.id, status: "done" }]);
}, 60_000);

test("a letter starts the clocks: 24 hours, 30 days, and a later date only for the 30-day items", async () => {
  const p = await signUp(), home = await addHome(p);
  const { letter: { id } } = await p.ok("POST", `/api/homes/${home}/letters`, letter());
  const due = () => Object.fromEntries(repairViews(scoped(p.ws), home, new Date("2026-12-10T16:00:00Z")).map((r) => [r.severity, r.due]));
  expect(due()).toEqual({ life: "2026-12-11T15:00:00.000Z", moderate: "2027-01-10T04:59:59.999Z" });
  await p.ok("PATCH", `/api/letters/${id}`, { extendedTo: "2027-01-31" });
  expect(due()).toEqual({ life: "2026-12-11T15:00:00.000Z", moderate: "2027-02-01T04:59:59.999Z" });
  expect(overview({ data: scoped(p.ws) }, new Date("2026-12-12T00:00:00Z"))[0]!.next).toMatchObject({ overdue: true, kind: "24-hours" });
  await p.ok("PATCH", `/api/letters/${id}`, { closed: true });
  expect(due()).toEqual({ life: null, moderate: null });
});

test("a repair from your own walk has no deadline", async () => {
  const p = await signUp(); await walked(p);
  expect(repairViews(scoped(p.ws))[0]!.due).toBeNull();
});

test("nonsense from a phone is refused", async () => {
  const p = await signUp(), home = await addHome(p);
  for (const a of [answer("kitchen", "no-such-check"), answer("../x", "outlets"), answer("kitchen", "outlets", { faults: ["made.up"] }), answer("kitchen", "outlets", { at: "yesterday" }), answer("kitchen", "outlets", { note: "x".repeat(2001) })])
    expect((await putWalk(p, uuid(), home, [a])).status).toBe(400);
  expect(await rows(p, "walk")).toEqual([]);
});

test("the PDF opens, has the photo, and copes with other alphabets and a missing photo", async () => {
  const p = await signUp(), home = await addHome(p, { name: "Дом 猫 Ñandú 🏠" }), walk = uuid(), photo = uuid();
  await putWalk(p, walk, home, oneBad([photo, uuid()]).map((a) => ({ ...a, note: a.note && `${a.note} ${"long".repeat(80)} ünï 漢字` })));
  await p.ok("POST", `/api/walks/${walk}/photos`, photoForm({ id: photo }));
  const res = await p.get(`/api/walks/${walk}/report`);
  expect([res.status, res.headers.get("content-type")]).toEqual([200, "application/pdf"]);
  const bytes = await res.arrayBuffer();
  expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThanOrEqual(2);
  expect(bytes.byteLength).toBeGreaterThan(14_000);
});
