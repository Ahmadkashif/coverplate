// The day vouchers move to NSPIRE, and the words that follow it. Every sentence that goes out of date that day is written here or in local.ts, both ways.
import type { LocalRules } from "./data/local.ts";

/** HUD Notice PIH 2026-18 and 90 FR 46911. Until the day before, a housing authority may use the older standard. */
export const CHANGE_DAY = "2027-02-01";
/** The website has no workspace to take a day from, so it goes by the clock in Washington. */
export const SITE_ZONE = "America/New_York";

export const changed = (day: string) => day >= CHANGE_DAY;

export const changeWords = (day: string) => changed(day)
  ? { title: "The checklist has changed for vouchers", text: "HUD's newer standard, called NSPIRE, has replaced the older Housing Quality Standards for voucher homes. Every housing authority has had to use it since February 1, 2027. A home inspected before that day keeps the rules of its inspection until the case is closed." }
  : { title: "The checklist is changing for vouchers", text: "HUD's newer standard, called NSPIRE, replaces the older Housing Quality Standards for voucher homes. Housing authorities may keep using the older one only until February 1, 2027. Some have already moved. Yours can tell you its date." };

/** Which standard the questions follow, said where a home's housing authority is shown. */
export function standardWords(rules: Pick<LocalRules, "moved">, sample: boolean, day: string): string {
  if (sample || rules.moved) return changed(day) ? "This housing authority inspects by NSPIRE, HUD's standard for voucher homes." : "This housing authority already inspects by NSPIRE, HUD's newer standard.";
  return changed(day) ? "Questions follow NSPIRE, the standard for voucher homes since February 1, 2027."
    : "Questions follow NSPIRE, HUD's newer standard. Until February 1, 2027, your housing authority may still inspect by the older one. Ask which one it uses.";
}

/** An authority's own rules, in the words that are true on this day. */
export const saysOn = (rules: Pick<LocalRules, "says">, day: string): string[] => rules.says.map((x) => (typeof x === "string" ? x : day < x.from ? x.before : x.after));
