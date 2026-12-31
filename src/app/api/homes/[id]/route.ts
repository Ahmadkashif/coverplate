import { removeHome } from "@/product/homes";
import { HomeChange, type HomeRow } from "@/product/types";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws, params }) => { const { workspace_id: _, ...home } = ws.data.get<HomeRow & { workspace_id: string }>("home", params.id, "That home"); return { home }; });

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<HomeRow>("home", params.id, "That home");
  const c = await body(HomeChange);
  if (c.archived === false && old.archived_at) assertRoom(ws.id, "homes");
  const next = ws.data.update<HomeRow>("home", old.id, {
    ...(c.name !== undefined && { name: c.name }), ...(c.address !== undefined && { address: c.address }), ...(c.profile && { profile: JSON.stringify(c.profile) }), ...(c.rules && { rules: c.rules }),
    ...(c.zone && { zone: c.zone }), ...(c.inspectionOn !== undefined && { inspection_on: c.inspectionOn }), ...(c.archived !== undefined && { archived_at: c.archived ? new Date().toISOString() : null }),
  });
  const short = (h: HomeRow) => ({ name: h.name, address: h.address, inspection: h.inspection_on, rules: h.rules, profile: h.profile });
  ws.record(c.archived === undefined ? "home.changed" : c.archived ? "home.archived" : "home.restored", next.name, short(old), short(next));
  return { ok: true };
});

export const DELETE = api(({ ws, params }) => removeHome(ws, params.id));
