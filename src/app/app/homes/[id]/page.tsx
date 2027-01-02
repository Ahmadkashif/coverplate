import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { LetterActions } from "@/client/letter-actions";
import { AddRepair, DoneList, RepairList } from "@/client/repairs";
import { paymentStops } from "@/engine/deadlines";
import { standardWords } from "@/engine/change";
import { localRules } from "@/engine/data/local";
import { sources } from "@/engine/data/sources";
import { askOwner } from "@/product/finished";
import { repairViews, today } from "@/product/homes";
import type { HomeRow, LetterRow, PhotoRow, WalkRow } from "@/product/types";
import { niceDate, niceTime, PAYMENTS } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Home" };
export default async function Page({ params }: PageProps<"/app/homes/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  const home = ws.data.find<HomeRow>("home", id) ?? notFound();
  const walks = ws.data.list<WalkRow>("walk", { where: { home_id: id }, order: "walked_on", desc: true, added: true });
  const letters = ws.data.list<LetterRow>("letter", { where: { home_id: id }, order: "notified_at", desc: true });
  const repairs = repairViews(ws.data, id), open = repairs.filter((r) => !r.done), rules = localRules.find((r) => r.id === home.rules)!;
  const from = new Map(ws.data.list<PhotoRow>("photo", { where: { home_id: id }, limit: 100_000 }).map((p) => [p.id, p.walk_id]));
  /** What deleting a walk leaves behind. */
  const stays = (walk: string) => {
    const n = repairs.filter((r) => r.wasDone && r.places.some((p) => p.photos.some((x) => from.get(x) === walk))).length;
    return n ? ` ${n} ${n === 1 ? "repair that was" : "repairs that were"} marked as done ${n === 1 ? "stays, with its" : "stay, with their"} photos from this walk. Those go when an owner deletes the repair, or this home.` : "";
  };
  const finished = repairs.filter((r) => r.wasDone).length, ask = ws.role === "owner" ? null : askOwner(ws), t = today(home.zone), going = walks.find((w) => !w.finished_at);
  return (
    <>
      <p><Link href="/app">All homes</Link></p>
      <h1>{home.name}</h1>
      <p>{home.address && <>{home.address}<br /></>}{home.inspection_on ? home.inspection_on >= t ? `Inspection on ${niceDate(home.inspection_on)}.` : `Last inspection date you gave: ${niceDate(home.inspection_on)}.` : "No inspection date yet."} <Link href={`/app/homes/${id}/edit`}>Change details</Link></p>
      <p className="quiet">{rules.id !== "hud" && `${rules.name}. `}{standardWords(rules, ws.sample, t)}</p>
      {!home.archived_at && <p className="acts"><a className="button" href={going ? `/walk#${going.id}` : `/walk?home=${id}`}>{going ? "Carry on walking" : "Walk this home"}</a> <Link className="button second" href={`/app/homes/${id}/letter`}>Add an inspector&apos;s letter</Link></p>}

      {letters.map((l) => {
        const mine = repairs.filter((r) => r.fromLetter && ws.data.find<{ letter_id: string }>("repair", r.id)?.letter_id === l.id), last = mine.filter((r) => !r.done && r.due).map((r) => r.due!).sort()[0];
        const stops = last ? paymentStops(last, home.zone, home.rules) : null;
        return (
          <section key={l.id} className="plate" aria-label="Inspector's letter">
            <h2>Inspector&apos;s letter</h2>
            <p>You were told on {niceTime(l.notified_at, home.zone)}. {mine.length} {mine.length === 1 ? "item" : "items"}, {mine.filter((r) => r.done).length} done.{l.closed_at && " Closed, because the home passed."}</p>
            {!l.closed_at && last && <><p>The next repair is due <strong>{niceTime(last, home.zone)}</strong>. {PAYMENTS} {stops ? `Under ${rules.name}'s rules, payments would stop from ${niceDate(stops)}.` : "Ask it from which day."} Send proof of each repair before the deadline.</p>
              <p className="quiet">From <a href={sources.remedies!.url}>{sources.remedies!.title}</a>{rules.id !== "hud" && <> and <a href={sources[rules.source]!.url}>{rules.name}</a></>}. If your letter gives other dates, follow the letter.</p></>}
            <LetterActions letter={{ id: l.id, notifiedAt: l.notified_at, extendedTo: l.extended_to, closed: !!l.closed_at }} zone={home.zone} done={mine.filter((r) => r.wasDone).length} ask={ask} />
          </section>
        );
      })}

      <section aria-labelledby="rep"><h2 id="rep">Repairs</h2>
        {open.length ? <RepairList repairs={open} ask={ask} /> : <p>{walks.some((w) => w.finished_at) || letters.length ? "Nothing left to repair." : "Nothing yet. Walk the home, or add the inspector's letter, and the repairs appear here."}</p>}
        <DoneList repairs={repairs.filter((r) => r.done)} owner={ws.role === "owner"} />
        <AddRepair homeId={id} />
      </section>

      <section aria-labelledby="walks"><h2 id="walks">Walks</h2>
        {walks.length ? <ul className="plans plate">{walks.map((w) => <li key={w.id}><span>{niceDate(w.walked_on)}, {w.started_by}{!w.finished_at && ", not finished"}</span><span className="acts"><Link href={`/app/walks/${w.id}`}>Photo report</Link> <Do path={`/api/walks/${w.id}`} method="DELETE" confirm={`Delete this walk, its photos and any repairs still open from it?${stays(w.id)}`}>Delete</Do></span></li>)}</ul> : <p>No walks yet.</p>}
      </section>
      <details><summary>Put away or delete this home</summary><p>Putting it away hides it and frees a place in your plan. Deleting it removes its walks, photos and repairs for good.</p>
        <p className="acts"><Do path={`/api/homes/${id}`} method="PATCH" body={{ archived: !home.archived_at }}>{home.archived_at ? "Bring back" : "Put away"}</Do> {(!finished || !ask) && <Do path={`/api/homes/${id}`} method="DELETE" confirm={`Delete ${home.name} and everything in it?${finished ? ` ${finished} ${finished === 1 ? "repair was" : "repairs were"} marked as done. The photos that prove it go too.` : ""}`} then="/app">Delete home</Do>}</p>{finished > 0 && ask && <p className="quiet">This home has repairs that were marked as done. {ask} You can put it away.</p>}</details>
    </>
  );
}
