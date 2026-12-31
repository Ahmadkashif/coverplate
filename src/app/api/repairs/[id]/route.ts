import { finishRepair, removeRepair } from "@/product/homes";
import { RepairChange, type RepairRow } from "@/product/types";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<RepairRow>("repair", params.id, "That repair");
  const { done, costCents, ...rest } = await body(RepairChange);
  const change = { ...rest, ...(costCents !== undefined && { cost_cents: costCents }) };
  if (Object.keys(change).length) {
    const next = ws.data.update<RepairRow>("repair", old.id, change);
    const short = (r: RepairRow) => ({ title: r.title, trade: r.trade, severity: r.severity, note: r.note, cost: r.cost_cents, fix: r.fix });
    ws.record("repair.changed", next.title, short(old), short(next));
  }
  if (done !== undefined) finishRepair(ws, old, done);
  return { ok: true };
});
export const DELETE = api(({ ws, params }) => removeRepair(ws, params.id));
