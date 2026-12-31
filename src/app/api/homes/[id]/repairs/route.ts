import { randomUUID } from "node:crypto";
import { type HomeRow, RepairIn, type RepairRow } from "@/product/types";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => {
  const home = ws.data.get<HomeRow>("home", params.id, "That home");
  const { place, ...r } = await body(RepairIn);
  const repair = ws.data.insert<RepairRow>("repair", { ...r, home_id: home.id, key: `own|${randomUUID()}`, places: JSON.stringify(place ? [{ id: "own", name: place, note: "", photos: [] }] : []) });
  ws.record("repair.added", r.title);
  return { repair: { id: repair.id } };
});
