import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { PrintButton } from "@/client/print";
import { Pair, Shots } from "@/client/repairs";
import { Tag } from "@/client/tag";
import { sources } from "@/engine/data/sources";
import { type Found, reportOf } from "@/product/found";
import { answersOf } from "@/product/homes";
import type { HomeRow, WalkRow } from "@/product/types";
import { countLine, dayAt, DECIDES, niceDate, reportHeadline, SEVERITY, WHO_MARKED } from "@/product/words";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Photo report" };
export default async function Page({ params }: PageProps<"/app/walks/[id]">) {
  const ws = await pageWorkspace(), walk = ws.data.find<WalkRow>("walk", (await params).id) ?? notFound();
  const home = ws.data.get<HomeRow>("home", walk.home_id), { result: r, open, repaired, dates, here } = reportOf(ws.data, home, walk), says = reportHeadline(r, open, repaired);
  const by = [...new Set(answersOf(walk).map((a) => a.by))].join(", ") || walk.started_by;
  const used = new Set<string>(["checklist", ...r.findings.map((f) => f.source)]);
  const show = (f: Found) => {
    const taken = f.photos.filter((p) => here.has(p)), missing = f.photos.length - taken.length, label = `${f.placeName}, ${f.say}`;
    return (
      <article key={f.key} className="finding">
        <h3>{f.placeName}: {f.say}</h3>
        <p><Tag severity={f.severity} /> {f.done ? <><strong>Repaired.</strong> {f.marked}</> : <><strong>Open.</strong> {SEVERITY[f.severity].means}</>}{f.local && ` This comes from ${f.local}.`}</p>
        {f.note && <p>{f.note}</p>}
        <p><strong>Repair:</strong> {f.fix}</p>
        <p className="quiet">Checklist wording, {f.item}: &quot;{f.official}&quot;</p>
        {f.done || f.after.length > 0 ? <Pair before={taken.map((id) => ({ id }))} after={f.after} dates={dates} label={label} rooms={f.rooms} /> : <Shots ids={taken} label={label} />}
        {missing > 0 && <p className="quiet">{missing} {missing === 1 ? "photo is" : "photos are"} still on the phone that took {missing === 1 ? "it" : "them"}.</p>}
      </article>
    );
  };
  return (
    <>
      <p className="noprint"><Link href={`/app/homes/${home.id}`}>{home.name}</Link></p>
      <h1>Photo report: {home.name}</h1>
      <p>{home.address && <>{home.address}<br /></>}Walked on {niceDate(walk.walked_on)} by {by}{!walk.finished_at && ". Not finished"}<br />Repairs as they stood on {dayAt(new Date().toISOString(), home.zone)}</p>
      <p className="acts"><a className="button" href={`/api/walks/${walk.id}/report`} download>Download as PDF</a> <PrintButton /> {walk.finished_at ? <Do path={`/api/walks/${walk.id}`} method="PUT" body={{ homeId: home.id, walkedOn: walk.walked_on, answers: [], finished: false }} then={`/walk#${walk.id}`}>Change answers</Do> : <a href={`/walk#${walk.id}`}>Carry on walking</a>}</p>
      <h2>{says.title}</h2><p>{says.text}</p><p className="quiet">{DECIDES}</p>
      {open.length > 0 && <><h2>{countLine("Open", open)}</h2>{open.map(show)}</>}
      {repaired.length > 0 && <><h2>{countLine("Marked as repaired", repaired)}</h2><p>{WHO_MARKED}</p>{repaired.map(show)}</>}
      {r.cant.length > 0 && <section><h2>Couldn&apos;t be checked</h2><ul>{r.cant.map((c) => <li key={c.placeName + c.ask}>{c.placeName}: {c.ask} {c.note}</li>)}</ul></section>}
      {r.open.length > 0 && <section><h2>Not answered</h2><ul>{r.open.map((c) => <li key={c.placeName + c.ask}>{c.placeName}: {c.ask}</li>)}</ul></section>}
      <section><h2>Where the rules come from</h2><ul>{[...used].map((s) => { const x = sources[s]!; return <li key={s}><a href={x.url}>{x.title}</a>. {x.publisher}. Dated {niceDate(x.date)}. {x.note}</li>; })}</ul></section>
    </>
  );
}
