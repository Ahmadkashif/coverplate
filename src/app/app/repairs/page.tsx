import type { Metadata } from "next";
import { Do, ShareLink } from "@/client/account-forms";
import { DoneList, RepairList } from "@/client/repairs";
import { askOwner } from "@/product/finished";
import { repairViews } from "@/product/homes";
import type { HandoverRow } from "@/product/types";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "Repairs" };
export default async function Page() {
  const ws = await pageWorkspace(), all = repairViews(ws.data), open = all.filter((r) => !r.done);
  const helpers = ws.data.list<HandoverRow>("handover", { desc: true }).map((h) => { const mine = all.filter((r) => r.helper?.id === h.id); return { h, mine, done: mine.filter((r) => r.done).length }; }).filter((x) => x.mine.length);
  return (
    <>
      <h1>Repairs</h1>
      {open.length ? <><p>Pick repairs to hand to someone. They get a link that shows only those.</p><RepairList repairs={open} ask={ws.role === "owner" ? null : askOwner(ws)} showHome /></> : <p>Nothing open. Repairs appear here when you finish a walk or add an inspector&apos;s letter.</p>}
      <DoneList repairs={all.filter((r) => r.done)} owner={ws.role === "owner"} showHome />
      {helpers.length > 0 && <section aria-labelledby="help"><h2 id="help">With helpers</h2>{helpers.map(({ h, mine, done }) => <div key={h.id} className="plate"><h3>{h.name}</h3><p>{done} of {mine.length} done.</p><ShareLink kind="handover" id={h.id} link={getShare(ws, "handover", h.id)} /><Do path={`/api/handovers/${h.id}`} method="DELETE" confirm={`Take these back from ${h.name}? The link stops working.`}>Take back</Do></div>)}</section>}
    </>
  );
}
