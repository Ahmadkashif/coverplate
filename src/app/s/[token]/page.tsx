// What a helper sees: only the repairs they were handed. No prices, no other homes, no account.
import { quiet } from "@/client/quiet";
import { HelperJob } from "@/client/repairs";
import { jobsFor } from "@/product/homes";
import type { HandoverRow } from "@/product/types";
import { groupBy, niceTime } from "@/product/words";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";

// The helper needs the address, but not to know that the home is let with a voucher. So nothing here names us.
export const metadata = quiet("A list for you");
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const { row, workspaceId, workspaceName } = await pageShare<HandoverRow>("handover", token);
  const jobs = jobsFor(scoped(workspaceId), row.id), left = jobs.filter((j) => !j.done).length;
  return (
    <div className="helper">
      <main>
        <h1>Repairs for {row.name}</h1>
        <p>From {workspaceName}. {jobs.length === 0 ? "Nothing is on this list now." : left ? `${left} of ${jobs.length} still to do.` : "All done. Thank you."}</p>
        {row.message && <p className="strip">{row.message}</p>}
        {[...groupBy(jobs, (j) => j.home)].map(([home, list]) => <section key={home}><h2>{home}</h2>{list[0]!.address && <p>{list[0]!.address}</p>}<ul className="list">{list.map((j) => <HelperJob key={j.id} token={token} job={{ id: j.id, title: j.title, fix: j.fix, severity: j.severity, done: j.done, note: j.note, places: j.places, after: j.after, dueText: j.due ? niceTime(j.due, j.zone) : null }} />)}</ul></section>)}
      </main>
    </div>
  );
}
