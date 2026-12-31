import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { PrintButton } from "@/client/print";
import { Shots } from "@/client/repairs";
import { Tag } from "@/client/tag";
import { sources } from "@/engine/data/sources";
import { answersOf, resultOf } from "@/product/homes";
import type { HomeRow, PhotoRow, WalkRow } from "@/product/types";
import { DECIDES, headline, niceDate, SEVERITY } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Photo report" };
export default async function Page({ params }: PageProps<"/app/walks/[id]">) {
  const ws = await pageWorkspace(), walk = ws.data.find<WalkRow>("walk", (await params).id) ?? notFound();
  const home = ws.data.get<HomeRow>("home", walk.home_id), r = resultOf(walk), says = headline(r);
  const here = new Set(ws.data.list<PhotoRow>("photo", { where: { walk_id: walk.id }, limit: 5000 }).map((p) => p.id));
  const by = [...new Set(answersOf(walk).map((a) => a.by))].join(", ") || walk.started_by;
  const used = new Set<string>(["checklist", ...r.findings.map((f) => f.source)]);
  return (
    <>
      <p className="noprint"><Link href={`/app/homes/${home.id}`}>{home.name}</Link></p>
      <h1>Photo report: {home.name}</h1>
      <p>{home.address && <>{home.address}<br /></>}Walked on {niceDate(walk.walked_on)} by {by}{!walk.finished_at && ". Not finished"}</p>
      <p className="acts"><a className="button" href={`/api/walks/${walk.id}/report`} download>Download as PDF</a> <PrintButton /> {walk.finished_at ? <Do path={`/api/walks/${walk.id}`} method="PUT" body={{ homeId: home.id, walkedOn: walk.walked_on, answers: [], finished: false }} then={`/walk#${walk.id}`}>Change answers</Do> : <a href={`/walk#${walk.id}`}>Carry on walking</a>}</p>
      <h2>{says.title}</h2><p>{says.text}</p><p className="quiet">{DECIDES}</p>
      {r.findings.map((f) => {
        const missing = f.photos.filter((p) => !here.has(p)).length;
        return (
          <article key={f.key} className="finding">
            <h3>{f.placeName}: {f.say}</h3>
            <p><Tag severity={f.severity} /> {SEVERITY[f.severity].means}{f.local && ` This comes from ${f.local}.`}</p>
            {f.note && <p>{f.note}</p>}
            <p><strong>Repair:</strong> {f.fix}</p>
            <p className="quiet">Checklist wording, {f.item}: &quot;{f.official}&quot;</p>
            <Shots ids={f.photos.filter((p) => here.has(p))} label={`${f.placeName}, ${f.say}`} />
            {missing > 0 && <p className="quiet">{missing} {missing === 1 ? "photo is" : "photos are"} still on the phone that took {missing === 1 ? "it" : "them"}.</p>}
          </article>
        );
      })}
      {r.cant.length > 0 && <section><h2>Couldn&apos;t be checked</h2><ul>{r.cant.map((c) => <li key={c.placeName + c.ask}>{c.placeName}: {c.ask} {c.note}</li>)}</ul></section>}
      {r.open.length > 0 && <section><h2>Not answered</h2><ul>{r.open.map((c) => <li key={c.placeName + c.ask}>{c.placeName}: {c.ask}</li>)}</ul></section>}
      <section><h2>Where the rules come from</h2><ul>{[...used].map((s) => { const x = sources[s]!; return <li key={s}><a href={x.url}>{x.title}</a>. {x.publisher}. Dated {niceDate(x.date)}. {x.note}</li>; })}</ul></section>
    </>
  );
}
