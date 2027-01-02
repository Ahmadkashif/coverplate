// Turns answers into findings. It never says a home will pass: it says what was found, and what was not checked.
import { titleOf } from "./data/titles.ts";
import type { Answer, Finding, Profile, Severity } from "./types.ts";
import { deficiencies } from "./data/deficiencies.ts";
import { answerKey, faultKey, planWalk, rulesFor } from "./plan.ts";

export const RANK: Record<Severity, number> = { life: 0, severe: 1, moderate: 2, low: 3 };

/** HUD marks life-threatening, severe and moderate as a fail. Low is written down and does not fail the home. */
export const isLikelyFail = (s: Severity) => s !== "low";

export type Result = {
  findings: Finding[];
  counts: Record<Severity, number>;
  /** Asked and answered "fine", or marked as not there. */
  checked: number;
  problems: number;
  /** Questions the person could not check. They stay on the report. */
  cant: { placeName: string; ask: string; note: string }[];
  /** Questions with no answer yet. */
  open: { placeId: string; placeName: string; checkId: string; ask: string }[];
  total: number;
  state: "unfinished" | "likely-fail" | "notes-only" | "nothing-found";
};

export function judge(profile: Profile, answers: Answer[], date: string, localId = "hud"): Result {
  const local = rulesFor(localId);
  const table = new Map([...deficiencies, ...local.adds].map((d) => [d.id, d]));
  const byKey = new Map(answers.map((a) => [answerKey(a.placeId, a.checkId), a]));
  const findings: Finding[] = [];
  const cant: Result["cant"] = [];
  const open: Result["open"] = [];
  let checked = 0, problems = 0, total = 0;

  for (const place of planWalk(profile, date, localId)) {
    for (const check of place.checks) {
      total++;
      const a = byKey.get(answerKey(place.id, check.id));
      const picked = a?.state === "problem" ? check.every.filter((f) => a.faults.includes(faultKey(f))) : [];
      if (!a || (a.state === "problem" && picked.length === 0)) {
        // A problem with no fault chosen is unfinished, not fine.
        open.push({ placeId: place.id, placeName: place.name, checkId: check.id, ask: check.ask });
        continue;
      }
      if (a.state === "cant") { cant.push({ placeName: place.name, ask: check.ask, note: a.note }); continue; }
      if (a.state !== "problem") { checked++; continue; }
      problems++;
      for (const f of picked) {
        const d = table.get(f.def)!;
        const hud = d.severity[place.area]!;
        const severity = local.changes.find((c) => c.def === d.id && c.area === place.area)?.severity ?? hud;
        findings.push({
          key: `${place.id}/${check.id}/${faultKey(f)}`, placeId: place.id, placeName: place.name, area: place.area, checkId: check.id,
          def: d.id, item: d.item, official: d.text, say: titleOf(check.id, f), fix: f.fix, trade: f.trade ?? check.trade,
          severity, ...(severity !== hud ? { hudSeverity: hud } : {}), likelyFail: isLikelyFail(severity),
          ...(d.local || severity !== hud ? { local: local.name } : {}),
          note: a.note, photos: a.photos, source: d.local || severity !== hud ? local.source : "checklist",
        });
      }
    }
  }
  findings.sort((x, y) => RANK[x.severity] - RANK[y.severity]);
  const counts: Result["counts"] = { life: 0, severe: 0, moderate: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;
  const state = findings.some((f) => f.likelyFail) ? "likely-fail"
    : open.length || cant.length ? "unfinished"
    : findings.length ? "notes-only" : "nothing-found";
  return { findings, counts, checked, problems, cant, open, total, state };
}

/** How serious an item is when a letter names it without saying where: inside the home if HUD rates it there, else the most serious. */
export function usualSeverity(def: string, localId = "hud"): Severity | null {
  const local = rulesFor(localId), d = [...deficiencies, ...local.adds].find((x) => x.id === def);
  if (!d) return null;
  const changed = (["unit", "inside", "outside"] as const).filter((a) => d.severity[a]).map((a) => local.changes.find((c) => c.def === def && c.area === a)?.severity ?? d.severity[a]!);
  return d.severity.unit ? changed[0]! : changed.sort((a, b) => RANK[a] - RANK[b])[0]!;
}
