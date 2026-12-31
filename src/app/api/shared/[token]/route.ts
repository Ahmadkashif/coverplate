// A helper marks one of their own jobs as done, or not done, and may leave a note.
import { finishRepair } from "@/product/homes";
import { helperRoute } from "@/product/helper";
import { HelperReply } from "@/product/types";

export const POST = helperRoute(async ({ place, body, repair }) => {
  const { repairId, done, note } = await body(HelperReply);
  const r = repair(repairId);
  if (note !== undefined && note !== r.note) {
    place.data.update("repair", r.id, { note });
    place.record("repair.note", r.title, r.note, note);
  }
  finishRepair(place, r, done);
});
