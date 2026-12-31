import { randomUUID } from "node:crypto";
import { addPhoto } from "@/product/homes";
import { helperRoute } from "@/product/helper";
import { form } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = helperRoute(async ({ place, req, repair }) => {
  const sent = await form(req), file = sent.get("file");
  const r = repair(String(sent.get("repairId")));
  if (!(file instanceof File)) throw new Oops(400, "Choose a photo first.");
  await addPhoto(place, randomUUID(), file, { homeId: r.home_id, repairId: r.id });
  place.record("photo.added", r.title);
});
