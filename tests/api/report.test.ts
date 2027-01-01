import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { expect, test, vi } from "vitest";
import type { Answer } from "@/engine/index";
import { reportOf } from "@/product/found";
import { repairViews } from "@/product/homes";
import { reportPdf } from "@/product/report";
import { seedSample } from "@/product/seed";
import type { HomeRow, RepairRow, WalkRow } from "@/product/types";
import { history } from "@/server/audit";
import { scoped } from "@/server/scoped";
import { join, type Person, signUp } from "./helpers";
import { addHome, allFine, answer, jpg, oneBad, photoForm, putWalk, rows, uuid, walked } from "./made";

/** The words in a PDF of ours, and the pictures in it. The built-in letters are written as hex. */
async function read(bytes: Uint8Array | ArrayBuffer) {
  const pdf = await PDFDocument.load(bytes), pictures: Buffer[] = [];
  let words = "";
  for (const [, o] of pdf.context.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream)) continue;
    if (o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) { pictures.push(Buffer.from(o.contents)); continue; }
    let s = ""; try { s = inflateSync(o.contents).toString("latin1"); } catch { continue; }
    for (const m of s.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) words += `${Buffer.from(m[1]!, "hex").toString("latin1")} `;
  }
  return { words: words.replace(/\s+/g, " "), pictures };
}
const pdfOf = async (p: Person, walkId: string) => { const r = await p.get(`/api/walks/${walkId}/report`); expect(r.status).toBe(200); return read(await r.arrayBuffer()); };
const found = (p: Person, walkId: string) => { const data = scoped(p.ws), w = data.get<WalkRow>("walk", walkId); return reportOf(data, data.get<HomeRow>("home", w.home_id), w); };
const passes = /\bwill pass\b|\bpassed\b|\bapproved\b/i;

test("an open finding is counted and listed as open, with its photo", async () => {
  const p = await signUp(), { walkId } = await walked(p), { words, pictures } = await pdfOf(p, walkId);
  expect(words).toContain("1 thing likely to fail this home");
  expect(words).toContain("Walked on December 1, 2026");
  expect(words).toContain("Open: 1. Marked as repaired: 0.");
  expect(words).toContain("Repair list");
  expect(words).not.toContain("Nobody from the housing authority");
  expect(pictures).toHaveLength(1);
});

test("a repaired finding has its date, who marked it and both photos, and leaves the open count and the repair list", async () => {
  const p = await signUp(), { walkId, repairId } = await walked(p);
  await p.ok("POST", `/api/repairs/${repairId}/photos`, photoForm({}, new Uint8Array([...jpg, 0])));
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  const r = found(p, walkId);
  expect([r.open.length, r.repaired.length, r.repaired[0]!.after.length]).toEqual([0, 1, 1]);
  const { words, pictures } = await pdfOf(p, walkId);
  expect(words).toContain("1 thing likely to fail, now marked as repaired");
  expect(words).toContain("Open: 0. Marked as repaired: 1.");
  expect(words).toMatch(/Repaired\. Marked as done on [A-Z][a-z]+ \d+, \d{4} by \S/);
  expect(words).toMatch(/Before After Walk of December 1, 2026 Added [A-Z][a-z]+ \d+, \d{4}/);
  expect(words).toContain("Nobody from the housing authority has checked them.");
  expect(words).not.toContain("Repair list");
  expect(words).not.toMatch(passes);
  expect(pictures).toHaveLength(2);
});

test("a repair with no photos from before or after says so", async () => {
  const p = await signUp(), home = await addHome(p), walk = uuid();
  await putWalk(p, walk, home, oneBad(), true);
  await p.ok("PATCH", `/api/repairs/${scoped(p.ws).list<RepairRow>("repair")[0]!.id}`, { done: true });
  const { words, pictures } = await pdfOf(p, walk);
  expect(words).toContain("No photo from before the repair.");
  expect(words).toContain("No photo from after the repair.");
  expect(pictures).toHaveLength(0);
});

test("a repair that is not done after all goes back to open, and keeps its after photo", async () => {
  const p = await signUp(), { walkId, repairId } = await walked(p);
  await p.ok("POST", `/api/repairs/${repairId}/photos`, photoForm());
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: false });
  const { words } = await pdfOf(p, walkId);
  expect(words).toContain("1 thing likely to fail this home");
  expect(words).toContain("Before After");
  expect(words).not.toContain("Marked as done");
});

test("a problem that comes back is open on the new walk and still repaired on the old one", async () => {
  const p = await signUp(), { homeId, walkId, repairId } = await walked(p), second = uuid();
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  await new Promise((r) => setTimeout(r, 5));
  await putWalk(p, second, homeId, oneBad(), true);
  expect([found(p, walkId).repaired.length, found(p, second).open.length, found(p, second).repaired.length]).toEqual([1, 1, 0]);
});

test("two walks that share one open repair both show it as repaired when it is done", async () => {
  const p = await signUp(), { homeId, walkId, repairId } = await walked(p), second = uuid();
  await putWalk(p, second, homeId, oneBad(), true);
  expect([found(p, walkId).open.length, found(p, second).open.length]).toEqual([1, 1]);
  await new Promise((r) => setTimeout(r, 5));
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  expect([found(p, walkId).repaired.length, found(p, second).repaired.length]).toEqual([1, 1]);
});

test("a repair closed by a later walk says which walk found it fine", async () => {
  const p = await signUp(), { homeId, walkId } = await walked(p);
  await putWalk(p, uuid(), homeId, allFine(), true);
  const { words } = await pdfOf(p, walkId);
  expect(words).toContain("Found fine on the walk of December 1, 2026.");
  expect(words).not.toContain("Marked as done on");
});

test("a room added after the work was done opens the repair again", async () => {
  const p = await signUp(), { homeId, walkId, repairId, photoId } = await walked(p);
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  const more = [...oneBad([photoId]).filter((a) => !(a.placeId === "living" && a.checkId === "outlets")), answer("living", "outlets", { state: "problem", faults: ["elec.damaged"], at: new Date(Date.now() + 1000).toISOString() })];
  await putWalk(p, walkId, homeId, more, false);
  expect(found(p, walkId).open.map((f) => f.placeId)).toEqual(["living"]);
  await putWalk(p, walkId, homeId, more, true);
  expect([found(p, walkId).open.length, found(p, walkId).repaired.length]).toEqual([2, 0]);
});

test("the report of another workspace can't be opened, and its photos never reach this one", async () => {
  const a = await signUp(), b = await signUp(), one = await walked(a);
  await walked(b);
  expect((await b.get(`/api/walks/${one.walkId}/report`)).status).toBe(404);
});

test("the Done list has the room, the note and the day of each photo", async () => {
  const p = await signUp(), { photoId, repairId } = await walked(p), data = scoped(p.ws);
  const after = (await p.ok("POST", `/api/repairs/${repairId}/photos`, photoForm())).photo.id;
  await p.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  const r = repairViews(data)[0]!;
  expect(r).toMatchObject({ done: true, places: [{ name: "Kitchen", note: "By the sink", photos: [photoId] }], after: [after] });
  expect(r.dates[photoId]).toBe("Walk of December 1, 2026");
  expect(r.dates[after]).toMatch(/^Added [A-Z][a-z]+ \d+, \d{4}$/);
});

test("the photos of a finished repair stay, and only an owner can remove them once it is open again", async () => {
  const o = await signUp(), m = await join(o), { walkId, homeId, photoId, repairId } = await walked(o);
  const add = async () => (await o.ok("POST", `/api/repairs/${repairId}/photos`, photoForm())).photo.id as string;
  const after = await add(), extra = await add();
  // Open: an after photo can go.
  expect((await m.call("DELETE", `/api/photos/${extra}`)).status).toBe(200);
  await o.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  for (const p of [m, o]) for (const id of [after, photoId]) {
    expect((await p.call("DELETE", `/api/photos/${id}`)).status).toBe(409);
    expect((await p.get(`/api/photos/${id}`)).status).toBe(200);
  }
  // Changing the walk's answer can't take the first photo away either.
  await putWalk(m, walkId, homeId, oneBad([]).map((a) => ({ ...a, at: "2026-12-01T16:00:00.000Z" })), true);
  expect((await o.get(`/api/photos/${photoId}`)).status).toBe(200);
  expect(found(o, walkId).repaired[0]!.photos).toEqual([photoId]);
  await putWalk(m, walkId, homeId, allFine({ at: "2026-12-01T17:00:00.000Z" }), true);
  expect((await o.get(`/api/photos/${photoId}`)).status).toBe(200);
  // Opened again: they were proof, so only an owner can.
  await o.ok("PATCH", `/api/repairs/${repairId}`, { done: false });
  for (const p of [m, o]) for (const id of [after, photoId]) expect((await p.call("DELETE", `/api/photos/${id}`)).status).toBe(p === m ? 403 : 200);
});

test("an owner can remove a photo of a finished repair for good, and history says so", async () => {
  const o = await signUp(), m = await join(o), { walkId, homeId, photoId, repairId } = await walked(o);
  const after = (await o.ok("POST", `/api/repairs/${repairId}/photos`, photoForm())).photo.id as string;
  await o.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  const stale = (await o.ok("GET", `/api/walks/${walkId}`)).walk.answers;
  for (const id of [photoId, after]) {
    expect((await m.call("DELETE", `/api/photos/${id}?done=yes`)).status).toBe(403);
    expect((await o.get(`/api/photos/${id}`)).status).toBe(200);
    expect((await o.call("DELETE", `/api/photos/${id}?done=yes`)).status).toBe(200);
    expect((await o.get(`/api/photos/${id}`)).status).toBe(404);
  }
  expect([await rows(o, "photo"), await rows(o, "file")]).toEqual([[], []]);
  expect((await rows(o, "repair"))[0]!.status).toBe("done");
  expect(history(o.ws, { count: 50 }).filter((a) => a.action === "photo.removed").map((a) => a.subject)).toEqual([expect.stringMatching(/, after photo$/), expect.stringMatching(/, before photo$/)]);
  // A phone that still lists the photo can't bring it back, so the report never says that one is on its way.
  await putWalk(m, walkId, homeId, stale.map((a: Answer) => ({ ...a, at: "2026-12-01T18:00:00.000Z" })), true);
  expect(found(o, walkId).repaired[0]!.photos).toEqual([]);
  expect((await pdfOf(o, walkId)).words).not.toContain("not received");
});

test("the sample has one finished repair with both drawings, and every picture is in the PDF", async () => {
  // Newer releases of Node 24 keep small files in one shared block. This makes older ones do the same.
  const embed = vi.spyOn(PDFDocument.prototype, "embedJpg"), pool = Buffer.poolSize; Buffer.poolSize = 65536; for (let i = 0; i < 3; i++) Buffer.allocUnsafe(30_000).fill(1);
  try {
    const p = await signUp(), data = scoped(p.ws);
    await seedSample({ id: p.ws, data });
    expect(readFileSync("src/product/sample/alarm.jpg").buffer.byteLength).toBe(65536);
    const walk = data.list<WalkRow>("walk")[0]!, home = data.get<HomeRow>("home", walk.home_id), r = reportOf(data, home, walk);
    expect([r.open.length, r.repaired.length]).toEqual([7, 1]);
    expect(r.repaired[0]).toMatchObject({ say: "Window won't lock", photos: [expect.any(String)], after: [expect.any(String)] });
    const { words, pictures } = await read(await reportPdf({ id: p.ws, data }, home, walk));
    expect(words).toContain("6 things likely to fail this home");
    expect(words).toContain("1 more is marked as repaired.");
    expect(words).toContain("Open: 7 (6 likely to fail, 1 note only). Marked as repaired: 1.");
    expect(words).not.toMatch(/not received|can't be shown/);
    expect(words).not.toMatch(passes);
    // The PDF library reads a photo's memory from the start, so each one must have a block of its own.
    expect(embed).toHaveBeenCalledTimes(7);
    for (const [given] of embed.mock.calls) expect((given as Uint8Array).buffer.byteLength).toBe((given as Uint8Array).length);
    expect(pictures).toHaveLength(7);
    // Six different drawings: the outlet stands under two findings. Each is whole, from its first byte to its last.
    expect(new Set(pictures.map((x) => x.toString("base64"))).size).toBe(6);
    for (const x of pictures) expect([x.subarray(0, 2).toString("hex"), x.subarray(-2).toString("hex")]).toEqual(["ffd8", "ffd9"]);
  } finally { Buffer.poolSize = pool; embed.mockRestore(); }
});
