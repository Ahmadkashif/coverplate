// What a helper with a link may do. The kit's own limit for visitors is 30 changes an hour, which is too few for someone
// ticking off a day's repairs with photos, so these routes set their own.
import type { ZodType } from "zod";
import { addressOf, answer, json } from "../server/api.ts";
import { record } from "../server/audit.ts";
import { notFound } from "../server/errors.ts";
import { limit } from "../server/limit.ts";
import { assertCanWrite } from "../server/plans.ts";
import { scoped } from "../server/scoped.ts";
import { openShare } from "../server/share.ts";
import { type JobView, jobsFor, type Place } from "./homes.ts";
import type { HandoverRow, RepairRow } from "./types.ts";

type Params = Record<string, string>;
type Given = { place: Place; helper: HandoverRow; jobs: JobView[]; params: Params; req: Request; body: <B>(s: ZodType<B>) => Promise<B>; repair: (id: string) => RepairRow };

export function helperRoute(run: (x: Given) => Promise<Response | object | void> | Response | object | void) {
  return (req: Request, ctx: { params: Promise<Params> }) => answer(req, async () => {
    const params = await ctx.params;
    const visit = openShare<HandoverRow>(params.token, "handover", addressOf(req.headers));
    if (req.method !== "GET") { limit(`helper:${visit.row.id}`, 300, 3600); assertCanWrite(visit.workspaceId); }
    const data = scoped(visit.workspaceId), who = `${visit.row.name} (by link)`;
    const jobs = jobsFor(data, visit.row.id);
    const place: Place = { id: visit.workspaceId, userId: null, userName: who, data, record: (...a) => record({ workspaceId: visit.workspaceId, userId: null, userName: who }, ...a) };
    const repair = (id: string) => { if (!jobs.some((j) => j.id === id)) throw notFound("That repair"); return data.get<RepairRow>("repair", id); };
    return run({ place, helper: visit.row, jobs, params, req, body: (s) => json(req, s, 50_000), repair });
  });
}
