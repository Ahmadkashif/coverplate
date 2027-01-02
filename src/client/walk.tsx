"use client";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { localDate } from "@/engine/deadlines";
import { credit } from "@/engine/data/sources";
import { judge } from "@/engine/judge";
import { answerKey, faultKey, type PlannedCheck, type PlannedPlace, planWalk } from "@/engine/plan";
import { byTrade, repairsFrom } from "@/engine/repairs";
import type { Answer } from "@/engine/types";
import type { Pack } from "@/product/types";
import { DECIDES, headline, niceDate, SEVERITY } from "@/product/words";
import { Brand, Camera, Tick } from "./icons";
import { changeWalk, local, type LocalWalk, shrink, sync, type SyncState, tidy } from "./offline";
import { Tag } from "./tag";

const go = (hash: string) => { window.location.hash = hash; window.scrollTo(0, 0); };

export function WalkApp() {
  const [pack, setPack] = useState<Pack | null | undefined>(undefined);
  const [walks, setWalks] = useState<LocalWalk[]>([]);
  const [hash, setHash] = useState("");
  const [status, setStatus] = useState<SyncState | null>(null);
  const [kept, setKept] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Taps shown but not yet written to the phone. */
  const pending = useRef(0);

  const load = useCallback(async () => { try { setPack((await local.pack()) ?? null); const all = await local.walks(); if (!pending.current) setWalks(all); } catch (e) { setError((e as Error).message); setPack(null); } }, []);
  const send = useCallback(async () => { try { setStatus(await sync()); await load(); } catch (e) { setError((e as Error).message); } }, [load]);
  const soon = useCallback(() => { clearTimeout(timer.current); setStatus((s) => (s?.state === "offline" || s?.state === "signed-out" ? s : { state: "waiting", text: "Saved on this phone. Sending to your account.", photos: 0 })); timer.current = setTimeout(send, 1500); }, [send]);

  useEffect(() => {
    const read = () => setHash(window.location.hash.slice(1));
    const seen = () => { if (document.visibilityState === "visible") void send(); };
    read();
    void load().then(async () => { await send(); });
    window.addEventListener("hashchange", read); window.addEventListener("online", send); document.addEventListener("visibilitychange", seen);
    const every = setInterval(send, 60_000);
    void navigator.storage?.persist?.();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (e) => { if (e.data === "kept") setKept(true); });
      navigator.serviceWorker.register("/sw.js").then(async () => { (await navigator.serviceWorker.ready).active?.postMessage("keep"); }).catch(() => {});
      void caches?.match("/walk").then((x) => { if (x) setKept(true); });
    }
    return () => { window.removeEventListener("hashchange", read); window.removeEventListener("online", send); document.removeEventListener("visibilitychange", seen); clearInterval(every); clearTimeout(timer.current); };
  }, [load, send]);

  const [id = "", placeId = ""] = hash.split("/");
  const walk = walks.find((w) => w.id === id && w.ws === pack?.workspace.id);
  const change = useCallback(async (fn: (w: LocalWalk) => void) => {
    // Show the tap at once. What was really saved replaces it when the last write is done.
    const apply = (x: LocalWalk) => { fn(x); x.rev++; };
    pending.current++;
    setWalks((all) => all.map((x) => { if (x.id !== id) return x; const y = structuredClone(x); apply(y); return y; }));
    try {
      const w = await changeWalk(id, apply);
      if (--pending.current === 0) setWalks((all) => all.map((x) => (x.id === w.id ? w : x)));
      setError(""); soon();
    } catch (e) { pending.current--; await load(); setError((e as Error).message); }
  }, [id, soon, load]);

  if (pack === undefined) return <main id="main" className="walk"><p role="status">Opening your walks</p></main>;
  return (
    <div className="walk">
      <header className="walk-top">
        <a href="/app" aria-label="Coverplate, back to your homes"><Brand /></a>
        <p role="status" className={`sync ${status?.state ?? ""}`}>{status ? <>{status.text}{status.photos > 0 && ` ${status.photos} ${status.photos === 1 ? "photo" : "photos"} waiting.`} {status.state === "signed-out" && <a href="/sign-in?next=/walk">Sign in</a>}</> : "Checking for a signal"}</p>
      </header>
      <main id="main">
        <p role="alert" className="error">{error}</p>
        {!pack ? <NoHomes signedOut={status?.state === "signed-out"} /> : !walk ? <Pick pack={pack} walks={walks} kept={kept} started={async (w) => { await local.saveWalk(w); await load(); soon(); go(w.id); }} />
          : placeId === "done" ? <Finish walk={walk} user={pack.workspace.user} change={change} status={status} />
          : <Room key={`${id}/${placeId}`} walk={walk} placeId={placeId} user={pack.workspace.user} change={change} soon={soon} fail={setError} />}
      </main>
    </div>
  );
}

function NoHomes({ signedOut }: { signedOut: boolean }) {
  return <section className="plate"><h1>Get this phone ready</h1><p>{signedOut ? "Sign in once with a signal. After that your homes are kept on this phone and you can walk without one." : "Open this page once with a signal, so your homes can be kept on this phone."}</p>{signedOut && <a className="button" href="/sign-in?next=/walk">Sign in</a>}</section>;
}

function Pick({ pack, walks, kept, started }: { pack: Pack; walks: LocalWalk[]; kept: boolean; started: (w: LocalWalk) => Promise<void> }) {
  const [wanted, setWanted] = useState("");
  useEffect(() => { setWanted(new URLSearchParams(window.location.search).get("home") ?? ""); void tidy(); }, []);
  const going = walks.filter((w) => w.ws === pack.workspace.id && (!w.finished || w.sent !== w.rev));
  const homes = [...pack.homes].sort((a, b) => Number(b.id === wanted) - Number(a.id === wanted));
  const begin = (h: Pack["homes"][number]) => started({ id: crypto.randomUUID(), ws: pack.workspace.id, homeId: h.id, homeName: h.name, walkedOn: localDate(new Date(), h.zone), profile: h.profile, rules: h.rules, answers: [], finished: false, rev: 1, sent: 0 });
  return (
    <>
      {going.length > 0 && <section><h1>Carry on</h1><ul className="rows">{going.map((w) => { const r = judge(w.profile, w.answers, w.walkedOn, w.rules); return <li key={w.id}><button type="button" className="row" onClick={() => go(w.finished ? `${w.id}/done` : w.id)}><strong>{w.homeName}</strong><span>{niceDate(w.walkedOn)}. {r.total - r.open.length} of {r.total} answered</span>{w.problem && <span className="error">{w.problem}</span>}</button></li>; })}</ul></section>}
      <section>{going.length ? <h2>Start a new walk</h2> : <h1>Which home are you in?</h1>}
        {homes.length === 0 ? <p>You have no homes yet. <a href="/app/homes/new">Add your first home</a> while you have a signal.</p>
          : <ul className="rows">{homes.map((h) => <li key={h.id}><button type="button" className="row" onClick={() => begin(h)}><strong>{h.name}</strong><span>{h.address || "No address yet"}</span></button></li>)}</ul>}
      </section>
      <p className="quiet">{kept ? "This phone is ready to work with no signal." : "Getting this phone ready to work with no signal. Keep this page open for a moment."}</p>
    </>
  );
}

type Given = Partial<Answer> | ((old: Pick<Answer, "faults" | "photos">) => Partial<Answer>);
const useWalk = (walk: LocalWalk) => useMemo(() => {
  const places = planWalk(walk.profile, walk.walkedOn, walk.rules);
  const answers = new Map(walk.answers.map((a) => [answerKey(a.placeId, a.checkId), a]));
  // An answer we have reworded since is asked again while the walk is still open. Until then the old one counts.
  const done = (c: PlannedCheck, a: Answer | undefined) => !!a && (a.state !== "problem" || c.faults.some((f) => a.faults.includes(faultKey(f))));
  return { places, answers, left: (p: PlannedPlace) => p.checks.filter((c) => !done(c, answers.get(answerKey(p.id, c.id)))) };
}, [walk]);

function Room({ walk, placeId, user, change, soon, fail }: { walk: LocalWalk; placeId: string; user: string; change: (fn: (w: LocalWalk) => void) => Promise<void>; soon: () => void; fail: (m: string) => void }) {
  const { places, answers, left } = useWalk(walk);
  const [sure, setSure] = useState(false);
  const at = places.findIndex((p) => p.id === placeId), place = places[at], next = places[at + 1];
  const set = (c: PlannedCheck, given: Given) => change((w) => {
    const old = w.answers.find((a) => a.placeId === place!.id && a.checkId === c.id);
    const a: Answer = { placeId: place!.id, checkId: c.id, state: "ok", faults: [], note: "", photos: [], ...old, ...(typeof given === "function" ? given(old ?? { faults: [], photos: [] }) : given), at: new Date().toISOString(), by: user };
    w.answers = [...w.answers.filter((x) => x !== old), a]; w.finished = false;
  });
  if (!place) return (
    <>
      <p><button type="button" className="link" onClick={() => go("")}>All walks</button></p>
      <h1>{walk.homeName}</h1>
      <p>Go in any order. Answers save as you tap.</p>
      <ul className="rows">{places.map((p) => { const n = left(p).length, bad = p.checks.filter((c) => answers.get(answerKey(p.id, c.id))?.state === "problem").length;
        return <li key={p.id}><button type="button" className="row" onClick={() => go(`${walk.id}/${p.id}`)}><strong>{p.name}</strong><span>{n === 0 ? "All answered" : n === p.checks.length ? `${n} questions` : `${n} left`}{bad > 0 && `, ${bad} ${bad === 1 ? "problem" : "problems"}`}</span>{n === 0 && <Tick />}</button></li>; })}</ul>
      <div className="bar"><button type="button" onClick={() => go(`${walk.id}/done`)}>See what you found</button></div>
    </>
  );
  const open = left(place);
  // A question marked as a problem still waits for what is wrong. Saying that the rest is fine never covers it.
  const blank = open.filter((c) => answers.get(answerKey(place.id, c.id))?.state !== "problem");
  return (
    <>
      <p><button type="button" className="link" onClick={() => go(walk.id)}>All rooms</button></p>
      <h1>{place.name}</h1>
      <p>{open.length === 0 ? "All answered here." : `${open.length} of ${place.checks.length} left.`}</p>
      <ol className="checks">{place.checks.map((c) => <Item key={c.id} c={c} a={answers.get(answerKey(place.id, c.id))} set={(x) => set(c, x)} walk={walk} soon={soon} fail={fail} />)}</ol>
      <div className="bar">
        {blank.length > 0 && (sure
          ? <span role="group" aria-label="Mark the rest as fine"><strong>Did you look at {blank.length === 1 ? "it" : `all ${blank.length}`}?</strong> <button type="button" onClick={() => { setSure(false); void change((w) => { const t = new Date().toISOString(); for (const c of blank) w.answers = [...w.answers.filter((a) => !(a.placeId === place.id && a.checkId === c.id)), { placeId: place.id, checkId: c.id, state: "ok", faults: [], note: "", photos: [], at: t, by: user }]; }); }}>Yes, {blank.length === 1 ? "it's" : "they're"} fine</button> <button type="button" className="second" onClick={() => setSure(false)}>Not yet</button></span>
          : <button type="button" className="second" onClick={() => setSure(true)}>{blank.length === 1 ? "The last one is fine" : `The other ${blank.length} are fine`}</button>)}
        {!sure && <button type="button" onClick={() => go(next ? `${walk.id}/${next.id}` : `${walk.id}/done`)}>{next ? `Next: ${next.name}` : "See what you found"}</button>}
      </div>
    </>
  );
}

function Item({ c, a, set, walk, soon, fail }: { c: PlannedCheck; a?: Answer; set: (x: Given) => Promise<void>; walk: LocalWalk; soon: () => void; fail: (m: string) => void }) {
  const [note, setNote] = useState(a?.note ?? "");
  const [busy, setBusy] = useState(false);
  const q = `q-${c.id}`, retired = new Set(c.every.filter((f) => f.retired).map(faultKey)), before = c.every.filter((f) => f.retired && a?.faults.includes(faultKey(f)));
  const saveNote = useRef(() => {});
  saveNote.current = () => { if (a && note !== a.note) void set({ note }); };
  // A phone can be locked mid-sentence, so a note is saved when typing pauses, not only when leaving the box.
  useEffect(() => { const t = setTimeout(() => saveNote.current(), 700); return () => clearTimeout(t); }, [note]);
  const pick = (state: Answer["state"]) => set({ state, ...(state !== "problem" && { faults: [] }), ...(state === "problem" && c.faults.length === 1 && { faults: [faultKey(c.faults[0]!)] }) });
  const photo = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const ids: string[] = [];
      for (const f of [...files].slice(0, 12 - (a?.photos.length ?? 0))) { const id = crypto.randomUUID(); await local.savePhoto({ id, walkId: walk.id, ws: walk.ws, blob: await shrink(f), sent: false }); ids.push(id); }
      await set((old) => ({ photos: [...old.photos, ...ids] })); fail(""); soon();
    } catch (e) { fail((e as Error).message); } finally { setBusy(false); }
  };
  const choice = (state: Answer["state"], label: string): ReactNode => <button type="button" className={`choice ${state}`} aria-pressed={a?.state === state} onClick={() => pick(state)}>{label}</button>;
  return (
    <li className={`check ${a?.state ?? ""}`}>
      <h2 id={q}>{c.ask}</h2>
      <details><summary>How to check</summary><p>{c.how}</p>{c.sources.length > 0 && <p className="quiet">From: {credit(c.sources)}.</p>}</details>
      <div role="group" aria-labelledby={q} className="choices">{choice("ok", "Fine")}{choice("problem", "Problem")}{choice("none", "Not here")}{choice("cant", "Can't check")}</div>
      {a && (a.state === "problem" || a.state === "cant") && <div className="more">
        {a.state === "problem" && <fieldset><legend>What's wrong?{a.faults.length === 0 && <strong> Pick at least one.</strong>}</legend>{before.length > 0 && <p>You picked: {before.map((f) => f.say).join("; ")}. We have made the answers more exact since then. Please pick again.</p>}{c.faults.map((f) => <label key={faultKey(f)} className="tick"><input type="checkbox" checked={a.faults.includes(faultKey(f))} onChange={(e) => { const on = e.target.checked; void set((old) => ({ faults: [...old.faults.filter((x) => x !== faultKey(f) && (!on || !retired.has(x))), ...(on ? [faultKey(f)] : [])] })); }} /> <span>{f.say}</span></label>)}</fieldset>}
        <p data-part="field"><label htmlFor={`n-${q}`}>Note{a.state === "cant" ? ", such as why" : ", such as where"}</label><textarea id={`n-${q}`} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => saveNote.current()} /></p>
        {c.photo && <p className="quiet">{c.photo}</p>}
        {a.photos.length > 0 && <ul className="shots">{a.photos.map((id, i) => <li key={id}><Shot id={id} label={`Photo ${i + 1} of: ${c.ask}`} /><button type="button" className="link" onClick={async () => { await set((old) => ({ photos: old.photos.filter((x) => x !== id) })); const p = await local.photo(id); if (p && !p.sent) await local.dropPhoto(id); }}>Remove photo {i + 1}</button></li>)}</ul>}
        {a.photos.length < 12 && <label className="button second file"><Camera /> {busy ? "Saving photo" : "Add a photo"}<input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { void photo(e.target.files).finally(() => { e.target.value = ""; }); }} /></label>}
      </div>}
    </li>
  );
}

/** Shows the photo kept on this phone, or the one in the account when it was taken on another. */
function Shot({ id, label }: { id: string; label: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let u = ""; let off = false; void local.photo(id).then((p) => { if (off) return; u = p ? URL.createObjectURL(p.blob) : ""; setUrl(u || `/api/photos/${id}`); }); return () => { off = true; if (u) URL.revokeObjectURL(u); }; }, [id]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={label} /> : null;
}

function Finish({ walk, change, status }: { walk: LocalWalk; user: string; change: (fn: (w: LocalWalk) => void) => Promise<void>; status: SyncState | null }) {
  const r = useMemo(() => judge(walk.profile, walk.answers, walk.walkedOn, walk.rules), [walk]);
  const says = headline(r), jobs = byTrade(repairsFrom(r.findings)), saved = walk.finished && walk.sent === walk.rev && status?.state === "saved";
  const openRooms = [...new Map(r.open.map((o) => [o.placeId, o.placeName]))].map(([id, name]) => ({ id, name, n: r.open.filter((o) => o.placeId === id).length }));
  return (
    <>
      <p><button type="button" className="link" onClick={() => go(walk.id)}>All rooms</button></p>
      <h1>{says.title}</h1><p>{says.text}</p>
      {openRooms.length > 0 && <section className="plate"><h2>Not answered yet</h2><ul>{openRooms.map((o) => <li key={o.id}><button type="button" className="link" onClick={() => go(`${walk.id}/${o.id}`)}>{o.name}, {o.n}</button></li>)}</ul></section>}
      {jobs.map((g) => <section key={g.trade} className="plate"><h2>{g.name}</h2><ul className="found">{g.repairs.map((j) => <li key={j.key}><h3>{j.title}</h3><p>{j.places.map((p) => p.name).join(", ")}</p><p>{j.fix}</p><p><Tag severity={j.severity} /> {SEVERITY[j.severity].means}</p></li>)}</ul></section>)}
      {r.cant.length > 0 && <section className="plate"><h2>Couldn&apos;t be checked</h2><ul>{r.cant.map((c) => <li key={c.placeName + c.ask}>{c.placeName}: {c.ask} {c.note}</li>)}</ul></section>}
      <p className="quiet">{DECIDES}</p>
      <div className="bar">
        {!walk.finished ? <button type="button" onClick={() => change((w) => { w.finished = true; })}>Finish this walk</button>
          : saved ? <a className="button" href={`/app/walks/${walk.id}`}>Open the photo report</a>
          : <p role="status">Finished and saved on this phone. The photo report will be ready when you have a signal.</p>}
      </div>
    </>
  );
}
