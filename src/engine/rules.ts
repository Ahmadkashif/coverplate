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

/**
 * Why we ask about lead. Never says how old a home is unless the owner told us. HUD's rule leaves out every home without
 * a bedroom (24 CFR 35.110 and 35.115(a)(2)). The law, changed in 2017, leaves it out only when no child under 6 lives
 * there or is expected to (42 U.S.C. 4851b(27)). We ask in both cases.
 */
export function leadWhy(p: Profile): string {
  const why = p.yearBuilt === null
    ? "We don't know the year this home was built. If it was before 1978, old paint may hold lead."
    : "This home was built before 1978, so old paint may hold lead.";
  if (p.bedrooms > 0) return why;
  return `${why} ${p.childUnder6
    ? "HUD's lead paint rule leaves out homes without a bedroom, but the law covers them when a child under 6 lives there, or will. So we ask."
    : "HUD's lead paint rule leaves out homes without a bedroom. We ask anyway, to be careful."}`;
}

/** The year, then who the rule covers, then the small-area sizes in the answers. */
export function leadSources(p: Profile): string[] {
  return ["leadyear", ...(p.bedrooms === 0 ? ["leadlaw"] : []), p.programme === "pbv" ? "leadproject" : "leadchild", "leadsize"];
}
