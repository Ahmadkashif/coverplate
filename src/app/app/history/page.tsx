import type { Metadata } from "next";
import { checks } from "@/engine/data/checks";
import { history } from "@/server/audit";
import { stamp } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "History" };
const SAY: Record<string, string> = {
  "workspace.created": "created the workspace", "workspace.renamed": "renamed the workspace", "workspace.zone": "changed the time zone", "workspace.exported": "downloaded an export", "member.invited": "invited", "member.joined": "joined", "member.left": "lost a member", "member.role": "changed the role of", "invitation.cancelled": "cancelled an invitation",
  "walk.started": "started a walk", "walk.finished": "finished a walk", "walk.reopened": "reopened a walk", "walk.deleted": "deleted a walk", "answer.replaced": "changed someone else's answer", "repair.done": "marked as done", "repair.reopened": "marked as not done", "repair.added": "added a repair", "repair.changed": "changed a repair", "repair.deleted": "deleted a repair", "repair.note": "left a note", "photo.added": "added a photo", "photo.removed": "removed a photo from",
  "home.added": "added a home", "home.changed": "changed a home", "home.archived": "put a home away", "home.restored": "brought a home back", "home.deleted": "deleted a home", "letter.added": "added an inspector's letter", "letter.changed": "changed a letter", "letter.deleted": "deleted a letter", "repairs.handed": "handed repairs to", "repairs.taken.back": "took repairs back from", "link.made": "made a link", "link.renewed": "replaced a link", "link.stopped": "switched off a link",
};
const words = (v: string | null) => { if (!v || v === "null") return ""; try { const o = JSON.parse(v); return typeof o === "object" ? "" : String(o); } catch { return v; } };
export default async function Page() {
  const ws = await pageWorkspace(), { zone } = zoneOf(ws);
  const subject = (s: string) => s.split(", ").map((x) => checks.find((c) => c.id === x)?.ask ?? x).join(", ");
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes, newest first, in your workspace&apos;s time zone. The full record, with old and new values, is in <a href="/app/settings#data">your export</a>.</p>
      <ul className="log">{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><time dateTime={h.at}>{stamp(h.at, zone)}</time><strong>{h.user_name}</strong> {SAY[h.action] ?? h.action.replaceAll(".", " ")}{h.subject && h.action !== "workspace.zone" && `: ${subject(h.subject)}`}{(words(h.before) || words(h.after)) && <span className="quiet"> {[words(h.before) && `Before: ${words(h.before)}.`, words(h.after) && `After: ${words(h.after)}.`].filter(Boolean).join(" ")}</span>}</li>
      ))}</ul>
    </>
  );
}
