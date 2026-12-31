import type { Metadata } from "next";
import Link from "next/link";
import { deficiencies } from "@/engine/data/deficiencies";
import { localRules } from "@/engine/data/local";
import { sources } from "@/engine/data/sources";
import { niceDate } from "@/product/words";
export const metadata: Metadata = { title: "Where the rules come from", description: "The official documents behind each question, the places we cover, and what a walk can't tell you." };
export default function Page() {
  return (
    <div className="ruled">
      <h1>Where the rules come from</h1>
      <p>The checklist has {deficiencies.length} items. We took the wording and the severity of each from the inspection form HUD made for voucher homes, then wrote plain questions that lead to them. The result of a walk is worked out by fixed rules, not guessed by AI.</p>
      <h2>How a result is worked out</h2>
      <p>You choose what is wrong. Each choice points to one item on the checklist. Its severity depends on where it is: inside the home, in a shared part of the building, or outside. Life-threatening, severe and moderate items fail a voucher home. Low items are only noted.</p>
      <p>We don&apos;t give a score or a chance of passing. We have no inspection results to base one on.</p>
      <h2>How letters are read</h2>
      <p>Coverplate compares the words in each line with the checklist and suggests the closest item. You confirm or change it. We tested it on 31 lines from one housing authority&apos;s list of common failures. The first suggestion was right for 27, and the right item was among the first five for 30. Real letters vary more than that, so check every line.</p>
      <h2>Housing authorities we cover</h2>
      <p>HUD lets a housing authority add its own rules. We have read the documents of these four. For any other, you get HUD&apos;s checklist, and should ask your authority what it adds.</p>
      <ul>{localRules.filter((r) => r.id !== "hud").map((r) => <li key={r.id}><a href={sources[r.source]!.url}>{r.name}</a>{r.also && <> and <a href={sources[r.also]!.url}>its page on inspections</a></>}, {r.place}</li>)}</ul>
      <h2>What a walk can&apos;t tell you</h2>
      <ul><li>Whether the home will pass. Inspectors use judgment, and some use tools you don&apos;t have.</li><li>Whether wiring inside a wall is safe, or paint contains lead. That takes a licensed person or a test.</li><li>What your city&apos;s building or rental rules ask for.</li><li>Whether the form has changed since our copy. HUD updates it. Ours is dated {niceDate(sources.checklist!.date)}. In December 2026 we compared its life-threatening items with HUD&apos;s list from {niceDate(sources.lifelist!.date)}.</li></ul>
      <h2>Every source</h2>
      <ul>{Object.values(sources).map((s) => <li key={s.id}><a href={s.url}>{s.title}</a>. {s.publisher}. Dated {niceDate(s.date)}, read {niceDate(s.read)}. {s.note}</li>)}</ul>
      <p><Link href="/checklist">Search the whole checklist</Link></p>
    </div>
  );
}
