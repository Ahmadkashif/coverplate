import { randomUUID } from "node:crypto";
import { addPhoto } from "@/product/homes";
import type { RepairRow } from "@/product/types";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = api(async ({ ws, params, req }) => {
  const repair = ws.data.get<RepairRow>("repair", params.id, "That repair");
  const file = (await form(req)).get("file");
  if (!(file instanceof File)) throw new Oops(400, "Choose a photo first.");
  return { photo: { id: (await addPhoto(ws, randomUUID(), file, { homeId: repair.home_id, repairId: repair.id })).id } };
});
