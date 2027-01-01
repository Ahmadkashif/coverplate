"use client";
import { useId, useState } from "react";
import { TRADES } from "@/engine/repairs";
import type { Trade } from "@/engine/types";
import type { RepairView } from "@/product/homes";
import { groupBy, money, niceTime, SEVERITY } from "@/product/words";
import { Do } from "./account-forms";
import { Camera } from "./icons";
import { shrink } from "./offline";
import { send } from "./send";
import { Tag } from "./tag";

export const photo = (id: string, token?: string) => (token ? `/api/shared/${token}/photos/${id}` : `/api/photos/${id}`);

/** What the deadline is, in words. */
export function Due({ r }: { r: Pick<RepairView, "due" | "zone" | "deadline"> }) {
  const d = r.deadline;
  if (!d?.due) return null;
  const h = d.hoursLeft!, left = d.overdue ? "Late" : h < 48 ? `${h} ${h === 1 ? "hour" : "hours"} left` : `${Math.floor(h / 24)} days left`;
  return <p className={`due ${d.overdue || h < 48 ? "soon" : ""}`}><strong>{left}.</strong> Due {niceTime(d.due, r.zone)}{d.kind === "extended" && ", the later date you were given"}.</p>;
}
const PROOF = "Remove this photo for good? The repair stays marked as done, without this photo as proof. History shows that you removed it.";
const OLD_PROOF = "Remove this photo for good? The repair had it when it was marked as done, so it is proof. History shows that you removed it.";
/** `remove` takes a photo off at once, but never one of `proof`. `ask` is the question before an owner removes proof. */
export function Shots({ ids, label, token, remove, proof, ask, kind = "", says }: { ids: string[]; label: string; token?: string; says?: (id: string) => string; remove?: (id: string) => void; /** Photos a finished repair needs. Without it, all of them. */ proof?: string[]; ask?: string; kind?: "before " | "after " | "" }) {
  if (!ids.length) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <ul className="shots">{ids.map((id, i) => <li key={id}><a href={photo(id, token)}><img loading="lazy" src={photo(id, token)} alt={`${label}, photo ${i + 1}`} /></a>{says && <small>{says(id)}</small>}{remove && !proof?.includes(id) && <button type="button" className="link" onClick={() => remove(id)}>Remove {kind}photo {i + 1}</button>}
    {ask && (!proof || proof.includes(id)) && <Do path={`/api/photos/${id}?done=yes`} method="DELETE" confirm={ask}>{`Remove ${kind}photo ${i + 1}`}</Do>}</li>)}</ul>;
}

/** The photos of one problem, before and after. A side with no photo says so. */
export function Pair({ before, after, dates, label, ask, rooms = [] }: { /** Show an owner a way to remove each photo. */ ask?: boolean; before: { id: string; room?: string }[]; after: string[]; dates: Record<string, string>; label: string; rooms?: string[] }) {
  const room = new Map(before.map((b) => [b.id, b.room]));
  return (
    <div className="pair">
      <div><h4>Before</h4>{before.length ? <Shots ask={ask ? PROOF : undefined} kind="before " ids={before.map((b) => b.id)} label={`Before: ${label}`} says={(id) => [room.get(id), dates[id]].filter(Boolean).join(". ")} /> : <p className="quiet">No photo from before the repair.</p>}</div>
      <div><h4>After</h4>{after.length ? <Shots ask={ask ? PROOF : undefined} kind="after " ids={after} label={`After: ${label}`} says={(id) => dates[id] ?? ""} /> : <p className="quiet">No photo from after the repair.</p>}{after.length > 0 && rooms.length > 1 && <p className="quiet">From one repair that covers {rooms.join(", ")}.</p>}</div>
    </div>
  );
}

/** `ask` tells a member who can delete finished work. An owner has none. */
export function RepairList({ repairs, showHome, ask }: { repairs: RepairView[]; showHome?: boolean; ask: string | null }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [link, setLink] = useState("");
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const open = repairs.filter((r) => !r.done), groups = groupBy(open, (r) => r.trade);
  const toggle = (ids: string[], on: boolean) => setPicked((old) => { const n = new Set(old); for (const i of ids) if (on) n.add(i); else n.delete(i); return n; });
  const cents = open.reduce((n, r) => n + (r.cost ?? 0), 0), blank = open.filter((r) => r.cost === null).length;
  return (
    <div>
      {[...groups].map(([trade, list]) => (
        <section key={trade} className="plate" aria-label={TRADES[trade]}>
          <div className="head"><h3>{TRADES[trade]}</h3><button type="button" className="link" onClick={() => toggle(list.map((r) => r.id), !list.every((r) => picked.has(r.id)))}>{list.every((r) => picked.has(r.id)) ? "Pick none" : `Pick all ${list.length}`}</button></div>
          <ul className="jobs">{list.map((r) => <Repair key={r.id} r={r} ask={ask} showHome={showHome} picked={picked.has(r.id)} pick={(on) => toggle([r.id], on)} />)}</ul>
        </section>
      ))}
      {cents > 0 && <p>Cost so far: <strong>{money(cents)}</strong>{blank > 0 && `, with no price yet on ${blank} of ${open.length}`}.</p>}
      {link ? <section className="plate" aria-label="Link for your helper"><h3>Send this link to your helper</h3><p><code>{link}</code></p><p>It opens only these repairs, with no account needed. It works for 90 days.</p>
          <p><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setSay("Copied."); } catch { setSay("Select the link and copy it."); } }}>Copy link</button> <button type="button" className="second" onClick={() => window.location.reload()}>Done</button></p><p role="status">{say}</p></section>
        : picked.size > 0 && <form className="bar hand" onSubmit={async (e) => {
          e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setSay("");
          try { const out = await send<{ link: { url: string } }>("/api/handovers", { name: f.get("name"), message: f.get("message"), repairIds: [...picked] }); setLink(out.link.url); setPicked(new Set()); } catch (x) { setSay((x as Error).message); } finally { setBusy(false); }
        }}><strong>{picked.size} picked</strong><label>Helper&apos;s name <input name="name" required maxLength={100} /></label><label>Message (optional) <input name="message" maxLength={1000} /></label><button type="submit" disabled={busy}>Make a link for them</button><span role="alert" className="error">{say}</span></form>}
    </div>
  );
}

function Repair({ r, ask, picked, pick, showHome }: { r: RepairView; ask: string | null; picked: boolean; pick: (on: boolean) => void; showHome?: boolean }) {
  const id = useId();
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const act = async (run: () => Promise<unknown>) => { setBusy(true); setError(""); try { await run(); window.location.reload(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return (
    <li>
      <label className="tick"><input type="checkbox" checked={picked} onChange={(e) => pick(e.target.checked)} /> <span><strong>{r.title}</strong></span></label>
      <div className="body">
        <p>{showHome && <a href={`/app/homes/${r.homeId}`}>{r.home}</a>}{showHome && r.places.length > 0 && ": "}{r.places.map((p) => p.name).join(", ")}</p>
        {r.places.filter((p) => p.note).map((p) => <p key={p.id} className="quiet">{r.places.length > 1 && `${p.name}: `}{p.note}</p>)}
        {r.fix && <p>{r.fix}</p>}
        <p><Tag severity={r.severity} />{r.fromLetter ? " From the inspector's letter." : ""}{r.helper && ` With ${r.helper.name}.`}{r.cost !== null && ` ${money(r.cost)}.`}</p>
        <Due r={r} />
        {r.fineNow && <p className="quiet">The walk now says fine. This stays because it was marked as done once.</p>}
        {r.note && <p className="quiet">Note: {r.note}</p>}
        <Shots ids={r.places.flatMap((p) => p.photos)} label={r.title} kind="before " proof={r.proof} ask={ask ? undefined : OLD_PROOF} />
        {r.after.length > 0 && <><h4>After</h4><Shots ids={r.after} label={`After: ${r.title}`} kind="after " proof={r.proof} ask={ask ? undefined : OLD_PROOF} remove={(p) => act(() => send(`/api/photos/${p}`, {}, "DELETE"))} /></>}
        <p className="acts"><button type="button" className="second" disabled={busy} onClick={() => act(() => send(`/api/repairs/${r.id}`, { done: true }, "PATCH"))}>Mark as done</button> <button type="button" className="link" aria-expanded={edit} onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button>
          <label className="link file"><Camera /> Add an after photo<input type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void act(async () => { const d = new FormData(); d.set("file", new File([await shrink(f)], "after.jpg", { type: "image/jpeg" })); await send(`/api/repairs/${r.id}/photos`, d); }); }} /></label></p>
        {edit && <form className="wide" onSubmit={(e) => {
          e.preventDefault(); const f = new FormData(e.currentTarget), cost = String(f.get("cost")).replace(/[$,\s]/g, "");
          if (cost && !/^\d+(\.\d{1,2})?$/.test(cost)) { setError("Write the cost as a number, such as 85 or 85.50."); return; }
          void act(() => send(`/api/repairs/${r.id}`, { title: f.get("title"), fix: f.get("fix"), note: f.get("note"), trade: f.get("trade"), severity: f.get("severity"), costCents: cost ? Math.round(Number(cost) * 100) : null }, "PATCH"));
        }}>
          <p data-part="field"><label htmlFor={`${id}t`}>What needs doing</label><input id={`${id}t`} name="title" required maxLength={300} defaultValue={r.title} /></p>
          <p data-part="field"><label htmlFor={`${id}f`}>How</label><textarea id={`${id}f`} name="fix" rows={2} maxLength={1000} defaultValue={r.fix} /></p>
          <div className="two"><p data-part="field"><label htmlFor={`${id}w`}>Who fixes it</label><select id={`${id}w`} name="trade" defaultValue={r.trade}>{Object.entries(TRADES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></p>
            <p data-part="field"><label htmlFor={`${id}c`}>Cost in dollars</label><input id={`${id}c`} name="cost" inputMode="decimal" defaultValue={r.cost === null ? "" : (r.cost / 100).toFixed(2)} /></p></div>
          <p data-part="field"><label htmlFor={`${id}s`}>How serious</label><select id={`${id}s`} name="severity" defaultValue={r.severity}>{(["life", "severe", "moderate", "low"] as const).map((s) => <option key={s} value={s}>{SEVERITY[s].name}</option>)}</select></p>
          <p data-part="field"><label htmlFor={`${id}n`}>Note</label><textarea id={`${id}n`} name="note" rows={2} maxLength={2000} defaultValue={r.note} /></p>
          <button type="submit" disabled={busy}>Save</button> {!r.wasDone ? <button type="button" className="danger" disabled={busy} onClick={() => act(() => send(`/api/repairs/${r.id}`, {}, "DELETE"))}>Delete this repair</button>
            : ask ? <p className="quiet">This repair was marked as done once, so it and its photos from then are proof. {ask}</p>
              : <Do path={`/api/repairs/${r.id}`} method="DELETE" confirm="Delete this repair for good? It was marked as done once, and its photos are proof of that. They go too.">Delete this repair</Do>}
        </form>}
        <p role="alert" className="error">{error}</p>
      </div>
    </li>
  );
}

export function DoneList({ repairs, showHome, owner }: { repairs: RepairView[]; showHome?: boolean; owner?: boolean }) {
  const [error, setError] = useState("");
  if (!repairs.length) return null;
  return <details className="plate"><summary>Done, {repairs.length}</summary><ul className="jobs done">{repairs.map((r) => <li key={r.id}><p><strong>{r.title}</strong>{showHome && `, ${r.home}`}</p><p className="quiet">{r.doneAt && niceTime(r.doneAt, r.zone)}{r.doneBy && `, ${r.doneBy}`}{r.cost !== null && `, ${money(r.cost)}`}</p>{r.places.length > 0 && <p>{r.places.map((p) => p.name).join(", ")}</p>}{r.places.filter((p) => p.note).map((p) => <p key={p.id} className="quiet">{r.places.length > 1 && `${p.name}: `}{p.note}</p>)}{r.note && <p className="quiet">Note: {r.note}</p>}
    <Pair before={r.places.flatMap((p) => p.photos.map((id) => ({ id, room: r.places.length > 1 ? p.name : undefined })))} after={r.after} dates={r.dates} label={r.title} ask={owner} /><button type="button" className="link" onClick={async () => { try { await send(`/api/repairs/${r.id}`, { done: false }, "PATCH"); window.location.reload(); } catch (e) { setError((e as Error).message); } }}>Not done after all</button></li>)}</ul><p role="alert" className="error">{error}</p></details>;
}

export function AddRepair({ homeId }: { homeId: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  if (!open) return <p><button type="button" className="second" onClick={() => setOpen(true)}>Add a repair yourself</button></p>;
  return (
    <form className="plate wide" onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; try { await send(`/api/homes/${homeId}/repairs`, f); window.location.reload(); } catch (x) { setError((x as Error).message); } }}>
      <h3>Add a repair</h3>
      <p data-part="field"><label htmlFor="ar-t">What needs doing</label><input id="ar-t" name="title" required maxLength={300} /></p>
      <div className="two"><p data-part="field"><label htmlFor="ar-p">Where</label><input id="ar-p" name="place" maxLength={100} /></p>
        <p data-part="field"><label htmlFor="ar-w">Who fixes it</label><select id="ar-w" name="trade" defaultValue={"handyman" satisfies Trade}>{Object.entries(TRADES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></p></div>
      <p data-part="field"><label htmlFor="ar-s">How serious</label><select id="ar-s" name="severity" defaultValue="moderate">{(["life", "severe", "moderate", "low"] as const).map((s) => <option key={s} value={s}>{SEVERITY[s].name}</option>)}</select></p>
      <p role="alert" className="error">{error}</p>
      <button type="submit">Add repair</button> <button type="button" className="link" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}

/** One job on the page a helper opens from a link. */
export function HelperJob({ token, job }: { token: string; job: { id: string; title: string; fix: string; severity: RepairView["severity"]; done: boolean; note: string; places: RepairView["places"]; after: string[]; dueText: string | null } }) {
  const [note, setNote] = useState(job.note);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const act = async (run: () => Promise<unknown>) => { setBusy(true); setError(""); try { await run(); window.location.reload(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return (
    <li className={`plate ${job.done ? "is-done" : ""}`}>
      <h3>{job.title}</h3>
      <p>{job.places.map((p) => p.name).join(", ")}</p>{job.places.filter((p) => p.note).map((p) => <p key={p.id} className="quiet">{job.places.length > 1 && `${p.name}: `}{p.note}</p>)}
      {job.fix && <p>{job.fix}</p>}
      {job.severity === "life" && <p><Tag severity="life" /></p>}
      {job.dueText && !job.done && <p className="due"><strong>Due {job.dueText}.</strong></p>}
      <Shots ids={job.places.flatMap((p) => p.photos)} label={`Before: ${job.title}`} token={token} />
      {job.after.length > 0 && <><h4>After</h4><Shots ids={job.after} label={`After: ${job.title}`} token={token} /></>}
      <p data-part="field"><label htmlFor={`n-${job.id}`}>Note for the owner (optional)</label><textarea id={`n-${job.id}`} rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></p>
      <p className="acts"><button type="button" className={job.done ? "second" : ""} disabled={busy} onClick={() => act(() => send(`/api/shared/${token}`, { repairId: job.id, done: !job.done, note }))}>{job.done ? "Not done after all" : "Mark as done"}</button>
        {note !== job.note && <button type="button" className="second" disabled={busy} onClick={() => act(() => send(`/api/shared/${token}`, { repairId: job.id, done: job.done, note }))}>Save note only</button>}
        <label className="button second file"><Camera /> {busy ? "Sending" : "Add an after photo"}<input type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void act(async () => { if (note !== job.note) await send(`/api/shared/${token}`, { repairId: job.id, done: job.done, note }); const d = new FormData(); d.set("repairId", job.id); d.set("file", new File([await shrink(f)], "after.jpg", { type: "image/jpeg" })); await send(`/api/shared/${token}/photos`, d); }); }} /></label></p>
      <p role="alert" className="error">{error}</p>
    </li>
  );
}
