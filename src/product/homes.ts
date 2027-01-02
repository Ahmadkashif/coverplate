// The product's own rules about homes, walks, repairs, letters and helpers. Every read and write goes through one workspace.
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  type Answer, type Deadline, type Profile, type Result, type Severity, answerKey, checks, deadline, deficiencies, judge, localDate, mergeAnswers, paymentStops, RANK, repairsFrom, rulesFor,
} from "../engine/index.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { deleteFile, readFile, saveFile } from "../server/files.ts";
import { assertRoom } from "../server/plans.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Workspace } from "../server/workspace.ts";
import { photoDates, proofPhotos } from "./found.ts";
import { assertCanDelete } from "./finished.ts";
import { FINE_LATER, groupBy, ROOM_FINE } from "./words.ts";
import type { HandoverIn, HandoverRow, HomeRow, LetterIn, LetterRow, Pack, PhotoRow, RepairRow, WalkIn, WalkRow } from "./types.ts";

/** The part of a workspace these functions need, so tests, the seed script and links can use them too. */
export type Place = { id: string; userId: string | null; userName: string; data: Scoped; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };

/** Someone who is signed in. What was finished once needs an owner to delete it. */
export type Member = Place & Pick<Workspace, "role">;

export const profileOf = (r: { profile: string }) => JSON.parse(r.profile) as Profile;
export const answersOf = (w: WalkRow) => JSON.parse(w.answers) as Answer[];
export type RepairPlace = { id: string; name: string; note: string; photos: string[] };
export const placesOf = (r: RepairRow) => JSON.parse(r.places) as RepairPlace[];
export const resultOf = (w: WalkRow): Result => judge(profileOf(w), answersOf(w), w.walked_on, w.rules);

// Walks

/** Saves what a phone sends. Makes the walk when it is new, joins the answers when it is not. */
export function saveWalk(ws: Place, id: string, given: z.infer<typeof WalkIn>, now = new Date()): WalkRow {
  return db().transaction(() => {
    const home = ws.data.get<HomeRow>("home", given.homeId, "That home");
    let walk = ws.data.find<WalkRow>("walk", id);
    if (!walk) {
      if (db().prepare("select 1 from walk where id = ?").get(id)) throw new Oops(404, "That walk was not found.", "not_found");
      walk = ws.data.insert<WalkRow>("walk", { id, home_id: home.id, walked_on: given.walkedOn, profile: home.profile, rules: home.rules, started_by: ws.userName });
      ws.record("walk.started", home.name);
    }
    if (walk.home_id !== home.id) throw new Oops(409, "That walk belongs to another home.");
    const off = new Set(JSON.parse(walk.removed_photos) as string[]);
    const { answers, replaced } = mergeAnswers(answersOf(walk), given.answers.map((a) => ({ ...a, photos: a.photos.filter((p) => !off.has(p)) })), now);
    // Only another person's answer is worth a line. Someone changing their own mind is not news.
    for (const old of replaced) {
      const is = answers.find((a) => answerKey(a.placeId, a.checkId) === answerKey(old.placeId, old.checkId))!;
      if (old.by !== is.by) ws.record("answer.replaced", `${home.name}, ${old.placeId}, ${old.checkId}`, `${old.by}: ${old.state} ${old.note}`.trim(), `${is.by}: ${is.state} ${is.note}`.trim());
    }
    // Changing an answer can't take the first photo out from under a repair that is or was finished.
    const proof = new Set([...proofPhotos(ws.data, home.id, walk), ...oldProof(ws, home.id)]), had = new Map(answersOf(walk).map((a) => [answerKey(a.placeId, a.checkId), a.photos]));
    for (const a of answers) if (a.state === "problem") a.photos = [...new Set([...(had.get(answerKey(a.placeId, a.checkId)) ?? []).filter((p) => proof.has(p)), ...a.photos])];
    const wasDone = !!walk.finished_at;
    walk = ws.data.update<WalkRow>("walk", id, { answers: JSON.stringify(answers), finished_at: given.finished ? walk.finished_at ?? now.toISOString() : null });
    if (given.finished) {
      // Photos taken off an answer before finishing are deleted, not just hidden.
      const kept = new Set([...proof, ...answers.flatMap((x) => x.photos)]);
      for (const p of ws.data.list<PhotoRow>("photo", { where: { walk_id: id }, limit: 10_000 })) if (!kept.has(p.id)) removePhoto(ws, p.id);
      applyWalk(ws, home, walk);
      if (!wasDone) ws.record("walk.finished", home.name);
    } else if (wasDone) ws.record("walk.reopened", home.name);
    return walk;
  }).immediate();
}

/** Turns a finished walk into repairs. Work already done, prices and helpers are kept. */
function applyWalk(ws: Place, home: HomeRow, walk: WalkRow) {
  const wanted = repairsFrom(resultOf(walk).findings);
  const known = ws.data.list<RepairRow>("repair", { where: { home_id: home.id }, limit: 10_000 });
  const used = new Set<string>(), kept = new Set([...keptPhotos(ws, home.id).map((p) => p.id), ...oldProof(ws, home.id)]);
  for (const r of wanted) {
    const old = known.find((k) => k.key === r.key && (k.status === "open" || k.walk_id === walk.id));
    const facts = { def: r.def, item: r.item, title: r.title, fix: r.fix, severity: r.severity, places: JSON.stringify(r.places) };
    // Its first photos have no other walk to be seen on, or are proof, so they stay beside the new ones. A room that is fine now stays for its photos.
    if (old && kept.size) {
      const first = placesOf(old).map((x) => ({ ...x, photos: x.photos.filter((p) => kept.has(p)) })).filter((x) => x.photos.length), now = new Set(r.places.map((x) => x.id));
      facts.places = JSON.stringify([
        ...r.places.map((x) => ({ ...x, photos: [...new Set([...(first.find((f) => f.id === x.id)?.photos ?? []), ...x.photos])] })),
        ...first.filter((x) => !now.has(x.id)).map((x) => ({ ...x, note: x.note.endsWith(ROOM_FINE) ? x.note : `${x.note} ${ROOM_FINE}`.trim() })),
      ]);
    }
    if (old) {
      used.add(old.id);
      const had = new Set(placesOf(old).map((x) => x.id)), now = ws.data.update<RepairRow>("repair", old.id, { ...facts, title: old.title, fix: old.fix });
      // Done in the kitchen says nothing about a bedroom that was added later.
      if (r.places.some((x) => !had.has(x.id))) finishRepair(ws, now, false);
    }
    else used.add(ws.data.insert<RepairRow>("repair", { ...facts, home_id: home.id, walk_id: walk.id, key: r.key, trade: r.trade }).id);
  }
  const answers = new Map(answersOf(walk).map((a) => [answerKey(a.placeId, a.checkId), a]));
  for (const k of known) {
    if (used.has(k.id) || k.status === "done" || !k.def || k.letter_id) continue;
    // Changed to "fine" while this same walk was being edited: it was never a repair.
    // If it was marked as done once it stays, with its proof, and the list says that the walk now says fine.
    if (k.walk_id === walk.id) { if (!k.finished_at) ws.data.remove("repair", k.id); continue; }
    // Found on an earlier walk, and every place was looked at again and is fine now.
    const asking = checks.filter((c) => c.faults.some((f) => f.def === k.def)).map((c) => c.id);
    const places = placesOf(k);
    const fine = places.length > 0 && places.every((p) => {
      const seen = asking.map((c) => answers.get(answerKey(p.id, c))).filter((a) => a !== undefined);
      return seen.length > 0 && seen.every((a) => a.state === "ok" || a.state === "none");
    });
    if (fine) finishRepair(ws, k, true, `${FINE_LATER}${walk.walked_on}`);
  }
  dropUnused(ws, home.id);
}

export function finishRepair(ws: Place, r: RepairRow, done: boolean, who = ws.userName) {
  if ((r.status === "done") === done) return r;
  const out = ws.data.update<RepairRow>("repair", r.id, { status: done ? "done" : "open", done_at: done ? new Date().toISOString() : null, done_by: done ? who : null });
  ws.record(done ? "repair.done" : "repair.reopened", r.title);
  return out;
}

export function pack(ws: Place & { name: string; sample: boolean }): Pack {
  const homes = ws.data.list<HomeRow>("home", { where: { archived_at: null }, order: "name" });
  const live = new Set(homes.map((h) => h.id));
  return {
    workspace: { id: ws.id, name: ws.name, user: ws.userName, sample: ws.sample },
    homes: homes.map((h) => ({ id: h.id, name: h.name, address: h.address, profile: profileOf(h), rules: h.rules, zone: h.zone })),
    walks: ws.data.list<WalkRow>("walk", { where: { finished_at: null }, desc: true, limit: 50 }).filter((w) => live.has(w.home_id))
      .map((w) => ({ id: w.id, homeId: w.home_id, walkedOn: w.walked_on, profile: profileOf(w), rules: w.rules, answers: answersOf(w), finished: false })),
  };
}

// Photos

/** Sending the same photo twice is safe: phones repeat an upload when the signal drops. */
export async function addPhoto(ws: Place, id: string, file: File, to: { homeId: string; walkId?: string; repairId?: string }): Promise<PhotoRow> {
  const old = ws.data.find<PhotoRow>("photo", id);
  if (old) return old;
  if (db().prepare("select 1 from photo where id = ?").get(id)) throw new Oops(404, "That photo was not found.", "not_found");
  const most = to.repairId ? 12 : 1500;
  const n = (db().prepare("select count(*) n from photo where workspace_id = ? and walk_id is ? and repair_id is ?").get(ws.id, to.walkId ?? null, to.repairId ?? null) as { n: number }).n;
  if (n >= most) throw new Oops(409, `There are already ${most} photos here.`);
  const saved = await saveFile(ws.id, ws.userId, file);
  return ws.data.insert<PhotoRow>("photo", { id, home_id: to.homeId, walk_id: to.walkId, repair_id: to.repairId, file_id: saved.id, created_by: ws.userName });
}
/**
 * What a person may do. A photo that a repair had while it was marked as done is proof, also after someone opens the
 * repair again. Only an owner can remove it, for example for privacy. While the repair is marked as done they must ask
 * for that very photo, and `sure` is true. It leaves the walk and the repair too.
 */
export function takePhotoOff(ws: Member, id: string, sure = false) {
  const p = ws.data.get<PhotoRow>("photo", id, "That photo"), walk = p.walk_id ? ws.data.find<WalkRow>("walk", p.walk_id) : undefined;
  const now = proofPhotos(ws.data, p.home_id, walk).has(id);
  if (now && !sure) throw new Oops(409, "This photo belongs to a repair that is marked as done, so it stays. An owner can remove it from the Done list.", "repair_done");
  assertCanDelete(ws, { finished_at: now ? p.created_at : p.proof_at }, "This photo is proof of a repair that was marked as done.", "remove it");
  db().transaction(() => {
    const without = <T extends { photos: string[] }>(list: T[]) => JSON.stringify(list.map((x) => ({ ...x, photos: x.photos.filter((i) => i !== id) })));
    for (const r of ws.data.list<RepairRow>("repair", { where: { home_id: p.home_id }, limit: 10_000 })) {
      const before = placesOf(r).some((x) => x.photos.includes(id));
      if (before) ws.data.update("repair", r.id, { places: without(placesOf(r)) });
      if (before || p.repair_id === r.id) ws.record("photo.removed", `${r.title}, ${before ? "before" : "after"} photo`);
    }
    if (walk) ws.data.update("walk", walk.id, { answers: without(answersOf(walk)), removed_photos: JSON.stringify([...JSON.parse(walk.removed_photos), id]) });
    removePhoto(ws, id);
  }).immediate();
}
export function removePhoto(ws: Place, id: string) {
  const p = ws.data.remove<PhotoRow>("photo", id, "That photo");
  deleteFile(ws.id, p.file_id);
}
export const photoFile = (ws: Pick<Place, "id" | "data">, id: string) => readFile(ws.id, ws.data.get<PhotoRow>("photo", id, "That photo").file_id);

function removePhotos(ws: Place, where: Record<string, unknown>) {
  for (const p of ws.data.list<PhotoRow>("photo", { where, limit: 10_000 })) removePhoto(ws, p.id);
}
/** Photos that a repair had while it was marked as done, also when it is open again. */
const oldProof = (ws: Place, homeId: string) => ws.data.list<PhotoRow>("photo", { where: { home_id: homeId }, limit: 100_000 }).filter((p) => p.proof_at).map((p) => p.id);
/** First photos of finished repairs whose walk was deleted. */
const keptPhotos = (ws: Place, homeId: string) => ws.data.list<PhotoRow>("photo", { where: { home_id: homeId, walk_id: null, repair_id: null }, limit: 10_000 });
/** A kept photo goes with the last repair that shows it. */
function dropUnused(ws: Place, homeId: string) {
  const photos = keptPhotos(ws, homeId);
  if (!photos.length) return;
  const shown = new Set(ws.data.list<RepairRow>("repair", { where: { home_id: homeId }, limit: 10_000 }).flatMap((r) => placesOf(r).flatMap((x) => x.photos)));
  for (const p of photos) if (!shown.has(p.id)) removePhoto(ws, p.id);
}
export function removeHome(ws: Member, id: string) {
  ws.data.get<HomeRow>("home", id, "That home");
  const done = ws.data.list<RepairRow>("repair", { where: { home_id: id }, limit: 10_000 }).find((r) => r.finished_at);
  assertCanDelete(ws, { finished_at: done?.finished_at ?? null }, "This home has repairs that were marked as done.");
  removePhotos(ws, { home_id: id });
  ws.record("home.deleted", ws.data.remove<HomeRow>("home", id, "That home").name);
}
export function removeWalk(ws: Place, id: string) {
  const walk = ws.data.get<WalkRow>("walk", id, "That walk");
  // The newest first. Of two walks on one day that is the one added last.
  const others = ws.data.list<WalkRow>("walk", { where: { home_id: walk.home_id }, order: "walked_on", desc: true, added: true }).filter((w) => w.id !== id && w.finished_at).map((w) => ({ id: w.id, at: w.finished_at!, repairs: repairsFrom(resultOf(w).findings) }));
  for (const r of ws.data.list<RepairRow>("repair", { where: { walk_id: id }, limit: 10_000 })) {
    // Work that was finished once stays as it is, with its photos. A walk that saw it while it was open takes it over.
    if (r.finished_at) { ws.data.update("repair", r.id, { walk_id: others.find((w) => r.created_at <= w.at && (!r.done_at || w.at <= r.done_at) && w.repairs.some((x) => x.key === r.key))?.id ?? null }); continue; }
    // Another walk found it too, so it stays and belongs to that one.
    const also = others.map((w) => ({ id: w.id, r: w.repairs.find((x) => x.key === r.key) })).find((x) => x.r);
    if (also) ws.data.update("repair", r.id, { walk_id: also.id, places: JSON.stringify(also.r!.places) });
    else { removePhotos(ws, { repair_id: r.id }); ws.data.remove("repair", r.id); }
  }
  const mine = new Set(ws.data.list<PhotoRow>("photo", { where: { walk_id: id }, limit: 10_000 }).map((p) => p.id));
  for (const r of ws.data.list<RepairRow>("repair", { where: { home_id: walk.home_id }, limit: 10_000 })) {
    const places = placesOf(r), here = places.flatMap((x) => x.photos).filter((p) => mine.has(p));
    if (!here.length) continue;
    if (r.finished_at) for (const p of here) ws.data.update("photo", p, { walk_id: null, walked_on: walk.walked_on });
    else ws.data.update("repair", r.id, { places: JSON.stringify(places.map((x) => ({ ...x, photos: x.photos.filter((p) => !mine.has(p)) }))) });
  }
  removePhotos(ws, { walk_id: id });
  ws.data.remove("walk", id);
  ws.record("walk.deleted", `${ws.data.get<HomeRow>("home", walk.home_id).name}, ${walk.walked_on}`);
}
export function removeRepair(ws: Member, id: string) {
  assertCanDelete(ws, ws.data.get<RepairRow>("repair", id, "That repair"), "This repair was marked as done once.");
  removePhotos(ws, { repair_id: id });
  const r = ws.data.remove<RepairRow>("repair", id, "That repair");
  dropUnused(ws, r.home_id);
  ws.record("repair.deleted", r.title);
}

// Letters

const texts = new Map(deficiencies.map((d) => [d.id, d]));

export function addLetter(ws: Place, home: HomeRow, given: z.infer<typeof LetterIn>): LetterRow {
  return db().transaction(() => {
    const letter = ws.data.insert<LetterRow>("letter", { home_id: home.id, notified_at: new Date(given.notifiedAt).toISOString(), extended_to: given.extendedTo });
    const local = new Map(rulesFor(home.rules).adds.map((d) => [d.id, d]));
    for (const l of given.lines) {
      const d = l.def ? texts.get(l.def) ?? local.get(l.def) : undefined;
      const fix = checks.flatMap((c) => c.faults).find((f) => f.def === l.def && !f.retired)?.fix ?? "";
      ws.data.insert("repair", { home_id: home.id, letter_id: letter.id, key: `letter|${randomUUID()}`, def: d?.id, item: d?.item ?? "", title: l.text, fix, trade: l.trade, severity: l.severity });
    }
    ws.record("letter.added", home.name, null, `${given.lines.length} items`);
    return letter;
  }).immediate();
}
export function removeLetter(ws: Member, id: string) {
  ws.data.get<LetterRow>("letter", id, "That letter");
  const repairs = ws.data.list<RepairRow>("repair", { where: { letter_id: id }, limit: 1000 });
  assertCanDelete(ws, { finished_at: repairs.find((r) => r.finished_at)?.finished_at ?? null }, "This letter has repairs that were marked as done.");
  for (const r of repairs) removePhotos(ws, { repair_id: r.id });
  const letter = ws.data.remove<LetterRow>("letter", id, "That letter");
  ws.record("letter.deleted", ws.data.get<HomeRow>("home", letter.home_id).name);
}

/** Only an inspector's notice starts a clock. Repairs found on your own walk have no deadline. */
export function dueOf(r: RepairRow, letter: LetterRow | undefined, home: HomeRow, now = new Date()): (Deadline & { stops: string | null }) | null {
  if (!letter || letter.closed_at || r.status === "done") return null;
  const d = deadline(r.severity, letter.notified_at, home.zone, now, letter.extended_to);
  return { ...d, stops: d.due ? paymentStops(d.due, home.zone, home.rules) : null };
}

// Helpers

export function handOver(ws: Place, given: z.infer<typeof HandoverIn>): HandoverRow {
  return db().transaction(() => {
    const row = ws.data.insert<HandoverRow>("handover", { name: given.name, message: given.message });
    for (const id of given.repairIds) ws.data.update("repair", id, { handover_id: row.id }, "One of those repairs");
    ws.record("repairs.handed", given.name, null, `${given.repairIds.length} repairs`);
    return row;
  }).immediate();
}

export type JobView = { id: string; title: string; fix: string; item: string; severity: Severity; done: boolean; note: string; home: string; address: string; places: RepairPlace[]; after: string[]; due: string | null; zone: string };
/** What a helper sees: their jobs, and nothing about money, other homes or other helpers. */
/** Our own advice for the owner names the housing authority in a few places. A helper doesn't need to know that, so they get it without. */
export const forHelper = (fix: string) => fix.replace("get the clearance test your housing authority asks for", "get a clearance test").replace(" Ask the housing authority about moving the tenant while the work is done.", "").replace(" HUD lists this as a note, but it prevents falls.", " It prevents falls.");
export function jobsFor(data: Scoped, handoverId: string): JobView[] {
  const homes = new Map(data.list<HomeRow>("home").map((h) => [h.id, h]));
  const letters = new Map(data.list<LetterRow>("letter").map((l) => [l.id, l]));
  return data.list<RepairRow>("repair", { where: { handover_id: handoverId } }).filter((r) => homes.has(r.home_id)).map((r) => {
    const home = homes.get(r.home_id)!;
    return {
      id: r.id, title: r.title, fix: forHelper(r.fix), item: r.item, severity: r.severity, done: r.status === "done", note: r.note, home: home.name, address: home.address, places: placesOf(r),
      after: data.list<PhotoRow>("photo", { where: { repair_id: r.id } }).map((p) => p.id), due: dueOf(r, letters.get(r.letter_id ?? ""), home)?.due ?? null, zone: home.zone,
    };
  }).sort((a, b) => Number(a.done) - Number(b.done) || RANK[a.severity] - RANK[b.severity] || a.home.localeCompare(b.home));
}
/** Photos a helper's link may open: those on their own jobs. */
export const jobPhotos = (jobs: JobView[]) => new Set(jobs.flatMap((j) => [...j.after, ...j.places.flatMap((p) => p.photos)]));

// Lists for screens

export type RepairView = Omit<JobView, "address"> & { homeId: string; trade: RepairRow["trade"]; cost: number | null; doneBy: string | null; doneAt: string | null; helper: { id: string; name: string } | null; deadline: ReturnType<typeof dueOf>; fromLetter: boolean; dates: Record<string, string>; /** It was marked as done once. */ wasDone: boolean; /** Photos it had while it was marked as done. */ proof: string[]; /** Open again, but its walk now says that nothing is wrong. */ fineNow: boolean };
const saysFine = (w: WalkRow | undefined, key: string) => !!w?.finished_at && !repairsFrom(resultOf(w).findings).some((x) => x.key === key);
/** Repairs as the owner sees them, most urgent first. */
export function repairViews(data: Scoped, homeId?: string, now = new Date()): RepairView[] {
  const homes = new Map(data.list<HomeRow>("home").map((h) => [h.id, h]));
  const letters = new Map(data.list<LetterRow>("letter", { limit: 5000 }).map((l) => [l.id, l]));
  const helpers = new Map(data.list<HandoverRow>("handover", { limit: 5000 }).map((h) => [h.id, h.name]));
  const photos = data.list<PhotoRow>("photo", { where: homeId ? { home_id: homeId } : {}, limit: 100_000 }), byId = new Map(photos.map((p) => [p.id, p]));
  const walks = new Map(data.list<WalkRow>("walk", { where: homeId ? { home_id: homeId } : {}, limit: 10_000 }).map((w) => [w.id, w]));
  const after = groupBy(photos.filter((p) => p.repair_id), (p) => p.repair_id!);
  return data.list<RepairRow>("repair", { where: homeId ? { home_id: homeId } : {}, limit: 10_000 }).filter((r) => homeId || !homes.get(r.home_id)?.archived_at).map((r) => {
    const home = homes.get(r.home_id)!, d = dueOf(r, letters.get(r.letter_id ?? ""), home, now);
    return {
      id: r.id, title: r.title, fix: r.fix, item: r.item, severity: r.severity, done: r.status === "done", note: r.note, home: home.name, homeId: home.id, places: placesOf(r), after: (after.get(r.id) ?? []).map((p) => p.id), due: d?.due ?? null, zone: home.zone,
      trade: r.trade, cost: r.cost_cents, doneBy: r.done_by, doneAt: r.done_at, helper: r.handover_id ? { id: r.handover_id, name: helpers.get(r.handover_id) ?? "" } : null, deadline: d, fromLetter: !!r.letter_id,
      dates: photoDates([...placesOf(r).flatMap((p) => p.photos), ...(after.get(r.id) ?? []).map((p) => p.id)].map((i) => byId.get(i)).filter((p) => p !== undefined), walks, home.zone),
      wasDone: !!r.finished_at, proof: [...placesOf(r).flatMap((p) => p.photos), ...(after.get(r.id) ?? []).map((p) => p.id)].filter((p) => byId.get(p)?.proof_at),
      fineNow: r.status === "open" && !!r.finished_at && !!r.def && saysFine(walks.get(r.walk_id ?? ""), r.key),
    };
  }).sort((a, b) => Number(!a.due) - Number(!b.due) || (a.due ?? "").localeCompare(b.due ?? "") || RANK[a.severity] - RANK[b.severity] || a.title.localeCompare(b.title));
}

// Overview

export type HomeCard = { home: HomeRow; open: Record<Severity, number>; next: (Deadline & { stops: string | null }) | null; dues: (Deadline & { stops: string | null })[]; lastWalk: WalkRow | undefined; walking: WalkRow | undefined };
export function overview(ws: Pick<Place, "data">, now = new Date()): HomeCard[] {
  const walks = ws.data.list<WalkRow>("walk", { order: "walked_on", desc: true, added: true, limit: 5000 });
  const repairs = ws.data.list<RepairRow>("repair", { where: { status: "open" }, limit: 10_000 });
  const letters = new Map(ws.data.list<LetterRow>("letter", { limit: 5000 }).map((l) => [l.id, l]));
  return ws.data.list<HomeRow>("home", { order: "name" }).map((home) => {
    const mine = repairs.filter((r) => r.home_id === home.id);
    const open = { life: 0, severe: 0, moderate: 0, low: 0 };
    for (const r of mine) open[r.severity]++;
    const dues = mine.map((r) => dueOf(r, letters.get(r.letter_id ?? ""), home, now)).filter((d) => d !== null && d.due !== null).sort((a, b) => a!.due!.localeCompare(b!.due!)) as HomeCard["dues"];
    return { home, open, next: dues[0] ?? null, dues, lastWalk: walks.find((w) => w.home_id === home.id && w.finished_at), walking: walks.find((w) => w.home_id === home.id && !w.finished_at) };
  });
}

export function addHome(ws: Place, given: { name: string; address: string; profile: Profile; rules: string; zone: string; inspectionOn: string | null }): HomeRow {
  assertRoom(ws.id, "homes");
  const home = ws.data.insert<HomeRow>("home", { name: given.name, address: given.address, profile: JSON.stringify(given.profile), rules: given.rules, zone: given.zone, inspection_on: given.inspectionOn });
  ws.record("home.added", home.name);
  return home;
}
export const today = (zone: string, now = new Date()) => localDate(now, zone);
