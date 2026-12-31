import type { Metadata } from "next";
import Link from "next/link";
import { type HomeCard, overview, today } from "@/product/homes";
import { niceDate, niceTime } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Homes" };
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);
const inDays = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
const count = (c: HomeCard) => c.open.life + c.open.severe + c.open.moderate;

export default async function Page() {
  const ws = await pageWorkspace(), now = new Date();
  const all = overview(ws, now), live = all.filter((c) => !c.home.archived_at), put = all.filter((c) => c.home.archived_at);
  const needs = live.flatMap((c) => {
    const { home, next } = c, t = today(home.zone, now), out: { key: string; at: number; late?: boolean; text: string; to: string; go: string }[] = [];
    const urgent = c.dues.filter((d) => d.due && d.hoursLeft! < 24 * 10);
    if (next?.due && urgent.length) out.push({ key: `d${home.id}`, at: Date.parse(next.due), late: next.overdue || next.kind === "24-hours", text: `${home.name}: ${urgent.length} ${urgent.length === 1 ? "repair" : "repairs"} from the inspector's letter ${next.overdue ? "should have been done by" : "due by"} ${niceTime(next.due, home.zone)}.`, to: `/app/homes/${home.id}`, go: "See repairs" });
    if (home.inspection_on && home.inspection_on >= t && days(t, home.inspection_on) <= 45) {
      const n = days(t, home.inspection_on), left = count(c);
      const walked = c.lastWalk && days(c.lastWalk.walked_on, t) < 60;
      if (!walked || left) out.push({ key: `i${home.id}`, at: Date.parse(home.inspection_on), text: `${home.name}: inspection ${inDays(n)}, on ${niceDate(home.inspection_on)}. ${walked ? `${left} ${left === 1 ? "repair is" : "repairs are"} still open.` : "You haven't walked it yet."}`, to: walked ? `/app/homes/${home.id}` : `/walk?home=${home.id}`, go: walked ? "See repairs" : "Walk this home" });
    }
    if (c.walking) out.push({ key: `w${home.id}`, at: Infinity, text: `${home.name}: the walk of ${niceDate(c.walking.walked_on)} isn't finished.`, to: `/walk#${c.walking.id}`, go: "Carry on" });
    return out;
  }).sort((a, b) => a.at - b.at);
  if (!all.length) return (
    <>
      <h1>Add your first home</h1>
      <p>Tell us what the home is like, then walk it with your phone. You get a list of what is likely to fail, who should fix it, and a photo report.</p>
      <p><Link className="button" href="/app/homes/new">Add a home</Link></p>
      <p>Already failed an inspection? Add the home first, then paste the inspector&apos;s letter to see each deadline.</p>
    </>
  );
  return (
    <>
      <div className="head"><h1>Your homes</h1><Link className="button second" href="/app/homes/new">Add a home</Link></div>
      {needs.length > 0 && <section aria-labelledby="now"><h2 id="now">Needs you</h2><ul className="now">{needs.map((n) => <li key={n.key} className={n.late ? "late" : ""}><p>{n.text}</p><a href={n.to}>{n.go}</a></li>)}</ul></section>}
      <ul className="homes">{live.map((c) => <Card key={c.home.id} c={c} />)}</ul>
      {put.length > 0 && <details><summary>Put away, {put.length}</summary><ul>{put.map((c) => <li key={c.home.id}><Link href={`/app/homes/${c.home.id}`}>{c.home.name}</Link></li>)}</ul></details>}
    </>
  );
}

function Card({ c }: { c: HomeCard }) {
  const n = count(c);
  return (
    <li className="plate">
      <h3><Link href={`/app/homes/${c.home.id}`}>{c.home.name}</Link></h3>
      {c.home.address && <p className="quiet">{c.home.address}</p>}
      <p>{n ? <strong>{n} {n === 1 ? "repair" : "repairs"} open{c.open.life > 0 && `, ${c.open.life} life-threatening`}</strong> : c.lastWalk ? "No failing items open" : "Not walked yet"}</p>
      <p className="quiet">{c.lastWalk ? `Last walked ${niceDate(c.lastWalk.walked_on)}.` : ""} {c.home.inspection_on ? `Inspection ${niceDate(c.home.inspection_on)}.` : "No inspection date."}</p>
      <a className="button second" href={c.walking ? `/walk#${c.walking.id}` : `/walk?home=${c.home.id}`} aria-label={`${c.walking ? "Carry on" : "Walk this home"}, ${c.home.name}`}>{c.walking ? "Carry on" : "Walk this home"}</a>
    </li>
  );
}
