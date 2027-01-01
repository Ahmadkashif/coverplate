import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { repairViews } from "@/product/homes";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { join, type Person, signUp } from "./helpers";
import { addHome, allFine, letter, oneBad, photoForm, putWalk, rows, uuid, walked } from "./made";

const done = (p: Person, id: string, yes = true) => p.ok("PATCH", `/api/repairs/${id}`, { done: yes });
const addAfter = async (p: Person, id: string) => (await p.ok("POST", `/api/repairs/${id}/photos`, photoForm())).photo.id as string;
const del = async (p: Person, url: string) => (await p.call("DELETE", `/api/${url}`)).status;
const later = (list: ReturnType<typeof oneBad>, hour: number) => list.map((a) => ({ ...a, at: `2026-12-01T${hour}:00:00.000Z` }));
const view = (p: Person, id: string) => repairViews(scoped(p.ws)).find((r) => r.id === id)!;

test("who can delete a repair: never finished, finished, and opened again", async () => {
  const o = await signUp(), m = await join(o), name = o.email.split("@")[0];
  const make = async (state: "never" | "finished" | "reopened") => { const w = await walked(o); if (state !== "never") await done(m, w.repairId); if (state === "reopened") await done(m, w.repairId, false); return w; };
  for (const [state, status] of [["never", 200], ["finished", 403], ["reopened", 403]] as const) {
    const { repairId: id, homeId } = await make(state), r = await m.call("DELETE", `/api/repairs/${id}`);
    expect([state, r.status]).toEqual([state, status]);
    if (status === 403) { expect((await r.json()).error).toBe(`This repair was marked as done once. Only an owner can delete it. Ask ${name}.`); expect(await del(o, `repairs/${id}`)).toBe(200); }
    await o.ok("DELETE", `/api/homes/${homeId}`);
  }
  expect(await del(o, `repairs/${(await make("never")).repairId}`)).toBe(200);
});

test("photos: those from when it was finished need an owner, one added after it was opened again doesn't", async () => {
  const o = await signUp(), m = await join(o), { repairId, photoId } = await walked(o), before = await addAfter(m, repairId), mistake = await addAfter(m, repairId);
  expect(await del(m, `photos/${mistake}`)).toBe(200);
  await done(m, repairId); const during = await addAfter(m, repairId); await done(m, repairId, false); const added = await addAfter(m, repairId);
  expect(view(o, repairId)).toMatchObject({ wasDone: true, proof: [photoId, before, during] });
  for (const id of [photoId, before, during]) expect([await del(m, `photos/${id}`), await del(m, `photos/${id}?done=yes`)]).toEqual([403, 403]);
  expect(await del(m, `photos/${added}`)).toBe(200);
  // Finished a second time: what was added in between is proof too.
  const second = await addAfter(m, repairId); await done(m, repairId); await done(m, repairId, false);
  expect(await del(m, `photos/${second}`)).toBe(403);
  for (const id of [photoId, before, during, second]) expect(await del(o, `photos/${id}`)).toBe(200);
  expect([await rows(o, "photo"), await rows(o, "file")]).toEqual([[], []]);
});

test("the walk is no way around it: photos taken off, changed to fine, or deleted", async () => {
  const o = await signUp(), m = await join(o), { repairId, photoId, walkId, homeId } = await walked(o);
  await done(m, repairId); await done(m, repairId, false);
  await putWalk(m, walkId, homeId, later(oneBad([]), 16), true);
  expect(view(o, repairId)).toMatchObject({ done: false, fineNow: false, places: [{ photos: [photoId] }] });
  expect((await putWalk(m, walkId, homeId, later(allFine(), 17), true)).status).toBe(200);
  expect(view(o, repairId)).toMatchObject({ done: false, fineNow: true, places: [{ photos: [photoId] }] });
  expect(await del(m, `walks/${walkId}`)).toBe(200);
  expect(view(o, repairId)).toMatchObject({ done: false, fineNow: false, places: [{ photos: [photoId] }] });
  expect((await o.get(`/api/photos/${photoId}`)).status).toBe(200);
  expect(await del(m, `repairs/${repairId}`)).toBe(403); expect(await del(o, `repairs/${repairId}`)).toBe(200);
  expect([await rows(o, "photo"), await rows(o, "file")]).toEqual([[], []]);
});

test("a second walk keeps the proof from the first, also when the first is deleted, and in a room that is fine now", async () => {
  const o = await signUp(), m = await join(o), homeId = await addHome(o), one = uuid(), two = uuid(), [kitchen, living, newer] = [uuid(), uuid(), uuid()];
  const both = (a: string[], b: string[]) => oneBad(a).map((x) => (x.placeId === "living" && x.checkId === "outlets" ? { ...x, state: "problem" as const, faults: ["elec.damaged"], note: "By the door", photos: b } : x));
  await putWalk(o, one, homeId, both([kitchen], [living])); for (const id of [kitchen, living]) await o.ok("POST", `/api/walks/${one}/photos`, photoForm({ id }));
  await putWalk(o, one, homeId, both([kitchen], [living]), true);
  const id = (await rows(o, "repair"))[0]!.id; await done(m, id); await done(m, id, false);
  await putWalk(m, two, homeId, oneBad([newer])); await m.ok("POST", `/api/walks/${two}/photos`, photoForm({ id: newer }));
  for (let i = 0; i < 2; i++) await putWalk(m, two, homeId, oneBad([newer]), true);
  const places = () => Object.fromEntries(view(o, id).places.map((p) => [p.id, [p.note, p.photos]]));
  expect(places()).toEqual({ kitchen: ["By the sink", [kitchen, newer]], living: ["By the door The walk now says this room is fine.", [living]] });
  expect(await del(m, `walks/${one}`)).toBe(200);
  expect(places()).toEqual({ kitchen: ["By the sink", [kitchen, newer]], living: ["By the door The walk now says this room is fine.", [living]] });
  for (const p of [kitchen, living]) expect((await o.get(`/api/photos/${p}`)).status).toBe(200);
});

test("a letter with a repair that was finished once needs an owner", async () => {
  const o = await signUp(), m = await join(o), home = await addHome(o), add = async () => (await m.ok("POST", `/api/homes/${home}/letters`, letter())).letter.id as string;
  expect(await del(m, `letters/${await add()}`)).toBe(200);
  const id = await add(), repair = (await rows(o, "repair"))[0]!.id; await done(m, repair); await done(m, repair, false);
  const no = await m.call("DELETE", `/api/letters/${id}`);
  expect([no.status, (await no.json()).error]).toEqual([403, `This letter has repairs that were marked as done. Only an owner can delete it. Ask ${o.email.split("@")[0]}.`]);
  expect(await rows(o, "repair")).toHaveLength(2);
  expect(await del(o, `letters/${id}`)).toBe(200); expect(await rows(o, "repair")).toEqual([]);
});

test("a home with a repair that was finished once needs an owner, and any member can still put it away", async () => {
  const o = await signUp(), m = await join(o), never = await walked(o), was = await walked(o, "Oak");
  await done(m, was.repairId); await done(m, was.repairId, false);
  expect(await del(m, `homes/${never.homeId}`)).toBe(200);
  const no = await m.call("DELETE", `/api/homes/${was.homeId}`);
  expect([no.status, (await no.json()).error]).toEqual([403, `This home has repairs that were marked as done. Only an owner can delete it. Ask ${o.email.split("@")[0]}.`]);
  expect((await o.get(`/api/photos/${was.photoId}`)).status).toBe(200);
  await m.ok("PATCH", `/api/homes/${was.homeId}`, { archived: true }); expect(await del(m, `homes/${was.homeId}`)).toBe(403);
  expect(await del(o, `homes/${was.homeId}`)).toBe(200);
  expect([await rows(o, "photo"), await rows(o, "file"), await rows(o, "repair")]).toEqual([[], [], []]);
});

test("a repair found fine on a later walk, and one finished from a helper's link, are marked too", async () => {
  const o = await signUp(), one = await walked(o), two = await walked(o, "Oak");
  await putWalk(o, uuid(), one.homeId, allFine(), true);
  const { link } = await o.ok("POST", "/api/handovers", { name: "Sam", message: "", repairIds: [two.repairId] });
  await o.ok("POST", `/api/shared/${link.url.split("/").at(-1)}`, { repairId: two.repairId, done: true });
  for (const x of [one, two]) expect(view(o, x.repairId)).toMatchObject({ done: true, wasDone: true, proof: [x.photoId] });
});

test("work that was finished before this rule is protected too", async () => {
  const o = await signUp(), m = await join(o), a = await walked(o, "A"), b = await walked(o, "B"), c = await walked(o, "C");
  await o.ok("PATCH", `/api/repairs/${b.repairId}`, { title: "Only one with this title" });
  for (const x of [a, b]) await done(o, x.repairId); await done(o, b.repairId, false);
  // The tables as they were, then the change to them.
  db().exec("drop trigger repair_finished; drop trigger photo_of_finished; alter table repair drop column finished_at; alter table photo drop column proof_at");
  db().exec(readFileSync("migrations/0102_finished.sql", "utf8"));
  expect([a, b, c].map((x) => [view(o, x.repairId).wasDone, view(o, x.repairId).proof])).toEqual([[true, [a.photoId]], [true, [b.photoId]], [false, []]]);
  expect([await del(m, `repairs/${a.repairId}`), await del(m, `photos/${b.photoId}`), await del(m, `repairs/${c.repairId}`)]).toEqual([403, 403, 200]);
});
