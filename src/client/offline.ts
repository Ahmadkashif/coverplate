"use client";
// The walk lives on the phone first. Everything is written to the phone's own database, then sent when there is a signal.
import { mergeAnswers } from "@/engine/merge";
import type { Answer, Profile } from "@/engine/types";
import type { Pack } from "@/product/types";

export type LocalWalk = {
  id: string; ws: string; homeId: string; homeName: string; walkedOn: string; profile: Profile; rules: string; answers: Answer[]; finished: boolean;
  /** Goes up with each change. The server has everything when `sent` equals `rev`. */
  rev: number; sent: number;
  problem?: string;
};
export type LocalPhoto = { id: string; walkId: string; ws: string; blob: Blob; sent: boolean };

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  opening ??= new Promise((done, fail) => {
    const r = indexedDB.open("coverplate", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("meta"); r.result.createObjectStore("walk", { keyPath: "id" }); r.result.createObjectStore("photo", { keyPath: "id" }).createIndex("walk", "walkId"); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; done(r.result); };
    r.onerror = () => { opening = null; fail(new Error("This browser won't let us save on the phone. Turn off private browsing and try again.")); };
  });
  return opening;
}
type Store = "meta" | "walk" | "photo";
async function run<T>(store: Store, mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const d = await open();
  return new Promise((done, fail) => {
    const t = d.transaction(store, mode, { durability: "strict" });
    const r = act(t.objectStore(store));
    t.oncomplete = () => done((r ? r.result : undefined) as T);
    t.onabort = t.onerror = () => fail(new Error(t.error?.name === "QuotaExceededError" ? "This phone is out of space. Free some up, then try again." : "We couldn't save that on this phone. Try again."));
  });
}
export const local = {
  pack: () => run<Pack | undefined>("meta", "readonly", (s) => s.get("pack")),
  walks: () => run<LocalWalk[]>("walk", "readonly", (s) => s.getAll()),
  walk: (id: string) => run<LocalWalk | undefined>("walk", "readonly", (s) => s.get(id)),
  photo: (id: string) => run<LocalPhoto | undefined>("photo", "readonly", (s) => s.get(id)),
  photosOf: (walk: string) => run<LocalPhoto[]>("photo", "readonly", (s) => s.index("walk").getAll(walk)),
  saveWalk: (w: LocalWalk) => run("walk", "readwrite", (s) => { s.put(w); }),
  savePhoto: (p: LocalPhoto) => run("photo", "readwrite", (s) => { s.put(p); }),
  dropPhoto: (id: string) => run("photo", "readwrite", (s) => { s.delete(id); }),
  async dropWalk(id: string) { for (const p of await this.photosOf(id)) await this.dropPhoto(p.id); await run("walk", "readwrite", (s) => { s.delete(id); }); },
  async clear() { for (const s of ["meta", "walk", "photo"] as const) await run(s, "readwrite", (x) => { x.clear(); }); },
};

/** Changes one walk without losing what another change wrote a moment before. */
let queue: Promise<unknown> = Promise.resolve();
export function changeWalk(id: string, change: (w: LocalWalk) => LocalWalk | void): Promise<LocalWalk> {
  const next = queue.then(async () => {
    const w = await local.walk(id);
    if (!w) throw new Error("This walk is no longer on this phone.");
    const out = change(w) ?? w;
    await local.saveWalk(out);
    return out;
  });
  queue = next.catch(() => {});
  return next;
}

/** Makes a photo small enough to send over a weak signal. Drawing it again also leaves out the location a phone stores in it. */
export async function shrink(file: Blob, most = 1600): Promise<Blob> {
  let image: ImageBitmap;
  try { image = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("We can't read that picture. Take it again, or choose a JPEG or PNG."); }
  const k = Math.min(1, most / Math.max(image.width, image.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(image.width * k)); c.height = Math.max(1, Math.round(image.height * k));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(image, 0, 0, c.width, c.height); image.close();
  return new Promise((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error("We can't read that picture. Try another."))), "image/jpeg", 0.8));
}

export class SyncError extends Error { status: number; constructor(message: string, status: number) { super(message); this.status = status; } }
async function call(path: string, method: string, body?: unknown | FormData) {
  let r: Response;
  try { r = await fetch(path, { method, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body), headers: body === undefined || body instanceof FormData ? undefined : { "content-type": "application/json" }, cache: "no-store" }); } catch { throw new SyncError("No connection", 0); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new SyncError(out.error ?? "The server could not save that.", r.status);
  return out;
}

export type SyncState = { state: "saved" | "waiting" | "offline" | "signed-out" | "problem"; text: string; photos: number };
const count = async (ws: string | undefined) => {
  let photos = 0, walks = 0;
  for (const w of await local.walks()) if (w.ws === ws) { if (w.sent !== w.rev) walks++; photos += (await local.photosOf(w.id)).filter((p) => !p.sent).length; }
  return { photos, walks };
};
export async function waiting(): Promise<number> { const n = await count((await local.pack())?.workspace.id); return n.photos + n.walks; }

const allSent = async (w: LocalWalk) => w.sent === w.rev && !(await local.photosOf(w.id)).some((p) => !p.sent);

let busy: Promise<SyncState> | null = null;
/** Sends what is waiting, then fetches the homes again. Safe to call at any time. */
export function sync(): Promise<SyncState> { return (busy ??= doSync().finally(() => { busy = null; })); }

async function doSync(): Promise<SyncState> {
  const old = await local.pack();
  let problem = "";
  try {
    const now = (await call("/api/pack", "GET")) as Pack;
    // Someone else signed in on this phone. Keep the first person's unsent work apart; it is never sent to the wrong account.
    const ws = now.workspace.id;
    for (const w of await local.walks()) {
      if (w.ws !== ws) continue;
      if (await allSent(w)) continue;
      try { await sendWalk(w.id); } catch (e) {
        const s = (e as SyncError).status;
        if (s === 0 || s === 401 || s === 429) throw e;
        problem = s === 404 ? `${w.homeName} was deleted from the account, so this walk can't be saved there.` : (e as Error).message;
        await changeWalk(w.id, (x) => { x.problem = problem; });
      }
    }
    const pack = (await call("/api/pack", "GET")) as Pack;
    await run("meta", "readwrite", (s) => { s.put(pack, "pack"); });
    // Walks begun or carried on elsewhere. A copy with nothing left to send follows the account: it is refreshed, or removed when the walk was finished or deleted there.
    const live = new Map(pack.walks.map((w) => [w.id, w]));
    for (const w of await local.walks()) if (w.ws === ws && !w.finished && !live.has(w.id) && (await allSent(w)) && (await local.walk(w.id))?.rev === w.rev) await local.dropWalk(w.id);
    for (const w of pack.walks) {
      const homeName = pack.homes.find((h) => h.id === w.homeId)?.name ?? "";
      if (!(await local.walk(w.id))) await local.saveWalk({ ...w, ws, homeName, rev: 0, sent: 0 });
      else await changeWalk(w.id, (x) => (x.sent === x.rev ? { ...x, ...w, homeName } : x));
    }
  } catch (e) {
    const n = await count(old?.workspace.id), status = (e as SyncError).status;
    if (status === 401) return { state: "signed-out", text: "Saved on this phone. Sign in to save it to your account.", photos: n.photos };
    if (status === 0) return { state: "offline", text: "No signal. Everything is saved on this phone.", photos: n.photos };
    return { state: "problem", text: (e as Error).message, photos: n.photos };
  }
  if (problem) return { state: "problem", text: problem, photos: 0 };
  const n = await count((await local.pack())?.workspace.id);
  return n.walks + n.photos ? { state: "waiting", text: "Saving to your account", photos: n.photos } : { state: "saved", text: "Saved to your account", photos: 0 };
}

async function sendWalk(id: string) {
  const put = async (finished: boolean) => {
    const w = (await local.walk(id))!;
    const got = (await call(`/api/walks/${id}`, "PUT", { homeId: w.homeId, walkedOn: w.walkedOn, answers: w.answers, finished })) as { walk: { answers: Answer[] } };
    await changeWalk(id, (x) => { x.answers = mergeAnswers(x.answers, got.walk.answers, new Date()).answers; x.problem = undefined; if (finished === x.finished) x.sent = w.rev; });
  };
  const photos = (await local.photosOf(id)).filter((p) => !p.sent);
  if (photos.length) {
    await put(false);
    for (const p of photos) {
      const f = new FormData();
      f.set("id", p.id); f.set("file", new File([p.blob], "photo.jpg", { type: "image/jpeg" }));
      await call(`/api/walks/${id}/photos`, "POST", f);
      await local.savePhoto({ ...p, sent: true });
    }
  }
  await put((await local.walk(id))!.finished);
}

/** Clears finished walks that are safely in the account, so the phone doesn't fill up. */
export async function tidy() {
  for (const w of await local.walks()) if (w.finished && (await allSent(w))) await local.dropWalk(w.id);
}
