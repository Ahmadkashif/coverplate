// What a walk found, and what has happened to it since. The report page and the PDF both read this, so they always agree.
import { answerKey, type Finding, type Result } from "../engine/index.ts";
import { keyOf } from "../engine/repairs.ts";
import type { Scoped } from "../server/scoped.ts";
import { answersOf, placesOf, resultOf } from "./homes.ts";
import type { HomeRow, PhotoRow, RepairRow, WalkRow } from "./types.ts";
import { dayAt, FINE_LATER, niceDate } from "./words.ts";

/** `after` belongs to the whole repair. `rooms` is filled in when that repair covers more than one. */
export type Found = Finding & { done: boolean; marked: string; after: string[]; rooms: string[] };

/** The repair this walk made or shares. A finding only counts as repaired when that repair is marked as done. */
function repairFor(f: Finding, walk: WalkRow, repairs: RepairRow[]): RepairRow | undefined {
  const same = repairs.filter((r) => r.key === keyOf(f)), openFirst = (a: RepairRow, b: RepairRow) => Number(a.status === "done") - Number(b.status === "done");
  const own = same.filter((r) => r.walk_id === walk.id).sort(openFirst)[0];
  if (own) return own;
  // An earlier walk found it too, and it was still open when this walk looked. Later repairs are about a new problem.
  const then = walk.finished_at ?? walk.updated_at;
  return same.filter((r) => r.created_at <= then && (r.status === "open" || r.done_at! >= then)).sort(openFirst)[0];
}

export function reportOf(data: Scoped, home: HomeRow, walk: WalkRow): { result: Result; open: Found[]; repaired: Found[]; dates: Record<string, string>; here: Set<string> } {
  const result = resultOf(walk);
  const repairs = data.list<RepairRow>("repair", { where: { home_id: home.id }, limit: 10_000 });
  const photos = data.list<PhotoRow>("photo", { where: { home_id: home.id }, limit: 100_000 });
  const said = new Map(answersOf(walk).map((a) => [answerKey(a.placeId, a.checkId), a.at]));
  const all = result.findings.map((f): Found => {
    const r = repairFor(f, walk, repairs), places = r ? placesOf(r) : [], rooms = places.map((p) => p.name);
    // A room added after the work was done is not part of that work.
    const done = r?.status === "done" && (places.some((p) => p.id === f.placeId) || Date.parse(said.get(answerKey(f.placeId, f.checkId)) ?? "") <= Date.parse(r.done_at!));
    return { ...f, done, marked: done ? markedWords(r!.done_at!, r!.done_by, home.zone) : "", after: r ? photos.filter((p) => p.repair_id === r.id).map((p) => p.id) : [], rooms: rooms.length > 1 ? rooms : [] };
  });
  return {
    result, open: all.filter((f) => !f.done), repaired: all.filter((f) => f.done), here: new Set(photos.map((p) => p.id)),
    dates: photoDates(photos, new Map([[walk.id, walk]]), home.zone),
  };
}

/** The photos that prove a finished repair, before and after. They stay for as long as it is marked as done, unless an owner removes one. */
export function proofPhotos(data: Scoped, homeId: string, walk?: WalkRow): Set<string> {
  const done = data.list<RepairRow>("repair", { where: { home_id: homeId, status: "done" }, limit: 10_000 }), ids = new Set(done.map((r) => r.id));
  return new Set([
    ...data.list<PhotoRow>("photo", { where: { home_id: homeId }, limit: 100_000 }).filter((p) => p.repair_id && ids.has(p.repair_id)).map((p) => p.id),
    ...done.flatMap((r) => placesOf(r).flatMap((p) => p.photos)),
    ...(walk ? reportOf(data, data.get<HomeRow>("home", homeId), walk).repaired.flatMap((f) => f.photos) : []),
  ]);
}

/** A photo from a walk has the day of the walk. An after photo has the day it was added, because we can't know when it was taken. */
export function photoDates(photos: PhotoRow[], walks: Map<string, WalkRow>, zone: string): Record<string, string> {
  return Object.fromEntries(photos.map((p) => [p.id, p.repair_id ? `Added ${dayAt(p.created_at, zone)}` : p.walked_on ? `Walk of ${niceDate(p.walked_on)}` : walks.has(p.walk_id ?? "") ? `Walk of ${niceDate(walks.get(p.walk_id!)!.walked_on)}` : ""]));
}

export const markedWords = (at: string, by: string | null, zone: string) =>
  by?.startsWith(FINE_LATER) ? `Found fine on the walk of ${niceDate(by.slice(FINE_LATER.length))}.` : `Marked as done on ${dayAt(at, zone)}${by ? ` by ${by}` : ""}.`;
