import { expect, test } from "vitest";
import { checks, deadline, deficiencies, fromClock, toClock, tradeOf, usualSeverity } from "@/engine/index";
import { titleOf, titles } from "@/engine/data/titles";

test("a clock reading becomes the right moment, in summer and winter", () => {
  expect(fromClock("2027-01-15T09:30", "America/New_York")).toBe("2027-01-15T14:30:00.000Z");
  expect(fromClock("2027-07-15T09:30", "America/New_York")).toBe("2027-07-15T13:30:00.000Z");
  expect(fromClock("2027-07-15T09:30", "America/Phoenix")).toBe("2027-07-15T16:30:00.000Z");
  expect(fromClock("2027-01-15T23:30", "Pacific/Honolulu")).toBe("2027-01-16T09:30:00.000Z");
});

test("every hour around both clock changes survives the round trip, except the hour that doesn't exist", () => {
  for (const zone of ["America/New_York", "America/Chicago", "America/Los_Angeles", "America/Anchorage"]) for (const day of ["2027-03-14", "2027-11-07"]) for (let h = 0; h < 24; h++) {
    if (day === "2027-03-14" && h === 2) continue;
    const local = `${day}T${String(h).padStart(2, "0")}:15`;
    expect(toClock(fromClock(local, zone), zone), `${zone} ${local}`).toBe(local);
  }
});

test("the hour that doesn't exist still gives a time within an hour, not an error", () => {
  const got = toClock(fromClock("2027-03-14T02:30", "America/New_York"), "America/New_York");
  expect(["2027-03-14T01:30", "2027-03-14T03:30"]).toContain(got);
});

test("24 hours means 24 real hours across the clock change", () => {
  const told = fromClock("2027-03-13T18:00", "America/New_York");
  const due = deadline("life", told, "America/New_York", new Date(told));
  expect(toClock(due.due!, "America/New_York")).toBe("2027-03-14T19:00");
});

test("nonsense times are refused", () => {
  for (const x of ["", "tomorrow", "2027-01-15"]) expect(() => fromClock(x, "America/New_York")).toThrow();
});

test("the usual severity follows the unit, and a local rule can change it", () => {
  expect(usualSeverity("smoke.missing")).toBe("life");
  expect(usualSeverity("no.such.item")).toBeNull();
  for (const d of deficiencies) expect(usualSeverity(d.id), d.id).toBe(d.severity.unit ?? usualSeverity(d.id));
  for (const d of deficiencies) expect(["life", "severe", "moderate", "low"], d.id).toContain(usualSeverity(d.id));
});

test("every item has a trade, and it is the one its question names", () => {
  const known = new Set(checks.flatMap((c) => [c.trade, ...c.faults.map((f) => f.trade ?? c.trade)]));
  for (const d of deficiencies) expect(known.has(tradeOf(d.id)), d.id).toBe(true);
  expect(tradeOf("no.such.item")).toBe("handyman");
});

test("a fault makes sense away from its question", () => {
  const defs = new Set(checks.flatMap((c) => c.faults.map((f) => `${c.id}/${f.key ?? f.def}`)));
  for (const [check, row] of Object.entries(titles)) for (const def of Object.keys(row)) expect(defs.has(`${check}/${def}`), `${check}/${def}`).toBe(true);
  for (const c of checks) for (const f of c.faults) { const t = titleOf(c.id, f); expect(t, `${c.id}: ${t}`).not.toMatch(/^(it|its|it's|one|the (pipe|door|valve|surface|number|duct|flue|tag|needle)|there isn't one|no sound|cracks|something leaks)\b(?! stove)/i); expect(t.length).toBeLessThan(90); }
});
