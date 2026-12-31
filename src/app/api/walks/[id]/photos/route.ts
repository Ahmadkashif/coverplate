import { addPhoto } from "@/product/homes";
import { id, type WalkRow } from "@/product/types";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = api(async ({ ws, params, req }) => {
  const walk = ws.data.get<WalkRow>("walk", params.id, "That walk");
  const sent = await form(req), file = sent.get("file");
  if (!(file instanceof File)) throw new Oops(400, "Choose a photo first.");
  return { photo: { id: (await addPhoto(ws, id.parse(sent.get("id")), file, { homeId: walk.home_id, walkId: walk.id })).id } };
});
