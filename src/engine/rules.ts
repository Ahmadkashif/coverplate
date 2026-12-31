// Small rules that decide which questions apply. Each one restates an official rule.
import type { Profile } from "./types.ts";

/** HUD's cold-season window for the temperature check: October 1 to March 31. Date is YYYY-MM-DD. */
export function heatSeason(date: string): boolean {
  const month = Number(date.slice(5, 7));
  return month >= 10 || month <= 3;
}

const NO_HEAT_RULE = new Set(["HI", "PR", "GU", "VI", "AS", "MP"]);
/** 24 CFR 5.703(d)(9) leaves the places to a notice. 88 FR 40832 names these as the ones where permanent heat is not required. */
export function needsPermanentHeat(p: Profile): boolean {
  return !NO_HEAT_RULE.has(p.state.toUpperCase());
}

/**
 * Paint counts as a possible lead hazard in homes built before 1978 (24 CFR 35.110, "target housing"). For tenant
 * vouchers it also needs a child under 6 living there or expected to (24 CFR 35.1200). Project-based homes don't need
 * one (24 CFR 35.700). An unknown year is treated as old, which is the careful side.
 */
export function leadApplies(p: Profile): boolean {
  const old = p.yearBuilt === null || p.yearBuilt < 1978;
  return old && (p.programme === "pbv" || p.childUnder6);
}

/** Why we ask about lead. Never says how old a home is unless the owner told us. */
export function leadWhy(p: Profile): string {
  return p.yearBuilt === null
    ? "We don't know the year this home was built. If it was before 1978, old paint may hold lead."
    : "This home was built before 1978, so old paint may hold lead.";
}

/** The year, then who the rule covers, then the small-area sizes in the answers. */
export function leadSources(p: Profile): string[] {
  return ["leadyear", p.programme === "pbv" ? "leadproject" : "leadchild", "leadsize"];
}
