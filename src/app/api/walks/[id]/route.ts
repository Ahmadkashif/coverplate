import { answersOf, removeWalk, saveWalk } from "@/product/homes";
import { WalkIn, type WalkRow } from "@/product/types";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

const view = (w: WalkRow) => ({ walk: { id: w.id, homeId: w.home_id, walkedOn: w.walked_on, finished: !!w.finished_at, answers: answersOf(w) } });
export const GET = api(({ ws, params }) => view(ws.data.get<WalkRow>("walk", params.id, "That walk")));
export const PUT = api(async ({ ws, params, body }) => {
  if (!/^[\w-]{10,64}$/.test(params.id)) throw new Oops(400, "That id is not valid.");
  return view(saveWalk(ws, params.id, await body(WalkIn)));
});
export const DELETE = api(({ ws, params }) => removeWalk(ws, params.id));
