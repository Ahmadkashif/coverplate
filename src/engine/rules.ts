// Small rules that decide which questions apply. Each one restates an official rule.
import type { Profile } from "./types.ts";

/** HUD's cold-season window for the temperature check: October 1 to March 31. Date is YYYY-MM-DD. */
export function heatSeason(date: string): boolean {
  const month = Number(date.slice(5, 7));
  return month >= 10 || month <= 3;
}

const NO_HEAT_RULE = new Set(["HI", "PR", "GU", "VI", "AS", "MP"]);
/** 24 CFR 5.703: a permanent heating source is not required in these warm places. */
export function needsPermanentHeat(p: Profile): boolean {
  return !NO_HEAT_RULE.has(p.state.toUpperCase());
}

/**
 * Paint counts as a possible lead hazard in homes built before 1978. For tenant vouchers it also needs a child under 6
 * living there or expected to. An unknown year is treated as old, which is the careful side.
 */
export function leadApplies(p: Profile): boolean {
  const old = p.yearBuilt === null || p.yearBuilt < 1978;
  return old && (p.programme === "pbv" || p.childUnder6);
}
