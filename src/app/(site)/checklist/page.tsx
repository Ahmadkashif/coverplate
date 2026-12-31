import type { Metadata } from "next";
import { Filter } from "@/client/filter";
import { deficiencies } from "@/engine/data/deficiencies";
import { sources } from "@/engine/data/sources";
import { niceDate, SEVERITY } from "@/product/words";
export const metadata: Metadata = { title: "The NSPIRE voucher checklist, searchable", description: "Every item on HUD's inspection checklist for voucher homes, with how serious each one is inside the home, in shared areas and outside." };
export default function Page() {
  const s = sources.checklist!;
  return (
    <>
      <div className="text"><h1>The voucher checklist, item by item</h1><p>HUD&apos;s own wording, with how serious each item is in each place. Life-threatening items get 24 hours. Severe and moderate items usually get 30 days. Notes don&apos;t fail a home.</p><p className="quiet">From <a href={s.url}>{s.title}</a>, dated {niceDate(s.date)}. {s.note}</p></div>
      <Filter><table><thead><tr><th scope="col">Item</th><th scope="col">What fails</th><th scope="col">In the home</th><th scope="col">Shared areas</th><th scope="col">Outside</th></tr></thead><tbody>{deficiencies.map((d) => <tr key={d.id}><th scope="row">{d.item}</th><td>{d.text}</td>{(["unit", "inside", "outside"] as const).map((a) => <td key={a}>{d.severity[a] ? SEVERITY[d.severity[a]].name : "Doesn't apply"}</td>)}</tr>)}</tbody></table></Filter>
    </>
  );
}
