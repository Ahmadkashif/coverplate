import type { Trade } from "./types.ts";
import { checks } from "./data/checks.ts";
export function tradeOf(def: string): Trade {
  for (const c of checks) { const f = c.faults.find((x) => x.def === def); if (f) return f.trade ?? c.trade; }
  return "handyman";
}
