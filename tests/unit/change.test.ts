import { expect, test } from "vitest";
import { changed, changeWords, saysOn, standardWords } from "@/engine/change";
import { checks } from "@/engine/data/checks";
import { localRules } from "@/engine/data/local";
import { federalHolidays, isWorkday, workday } from "@/engine/workdays";
import { houseSpots, letterLines } from "@/product/hero";

const rule = (id: string) => localRules.find((r) => r.id === id)!;

test("the words about the new standard turn to the past on February 1, 2027, and not a day before", () => {
  expect([changed("2027-01-31"), changed("2027-02-01"), changed("2027-02-02")]).toEqual([false, true, true]);
  expect(changeWords("2027-01-31").title).toBe("The checklist is changing for vouchers");
  const after = changeWords("2027-02-01");
  expect(after.title).toBe("The checklist has changed for vouchers");
  expect(`${after.title} ${after.text}`).not.toMatch(/is changing|may keep|only until|already moved/);
  expect(saysOn(rule("san-diego"), "2027-01-31")[0]).toBe("Moves to the new standard on February 1, 2027.");
  expect(saysOn(rule("san-diego"), "2027-02-01")[0]).toBe("Has used the new standard since February 1, 2027.");
  // Any other sentence of an authority that names a day to come has to be written both ways.
  for (const r of localRules) for (const s of saysOn(r, "2027-02-01")) expect(s, r.id).not.toMatch(/\b(moves to|will|until)\b/i);
});

test("a home says which standard is asked, and warns while an authority may still use the older one", () => {
  expect(standardWords(rule("hud"), false, "2027-01-31")).toContain("may still inspect by the older one. Ask which one it uses.");
  expect(standardWords(rule("hud"), false, "2027-02-01")).toBe("Questions follow NSPIRE, the standard for voucher homes since February 1, 2027.");
  expect(standardWords(rule("hud"), true, "2027-01-05")).toBe("This housing authority already inspects by NSPIRE, HUD's newer standard.");
  expect(standardWords(rule("rhode-island"), false, "2027-01-05")).toContain("already inspects by NSPIRE");
  expect(standardWords(rule("hud"), true, "2027-02-01")).not.toMatch(/already|newer/);
});

test("working days leave out weekends and federal holidays, also when a holiday is moved", () => {
  expect(federalHolidays(2027)).toEqual(["2027-01-01", "2027-01-18", "2027-02-15", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-10-11", "2027-11-11", "2027-11-25", "2027-12-24", "2027-12-31"]);
  expect(federalHolidays(2026)).toEqual(["2026-01-01", "2026-01-19", "2026-02-16", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-10-12", "2026-11-11", "2026-11-26", "2026-12-25"]);
  expect([isWorkday("2027-12-31"), isWorkday("2027-01-04"), isWorkday("2027-01-09")]).toEqual([false, true, false]);
  expect([workday("2027-01-10"), workday("2027-01-16"), workday("2027-04-04"), workday("2027-01-14")]).toEqual(["2027-01-11", "2027-01-19", "2027-04-05", "2027-01-14"]);
});

test("a cover stands under exposed wiring, and a broken outlet under its own item", () => {
  for (const id of ["outlets", "outside-power"]) {
    const offered = checks.find((c) => c.id === id)!.faults.filter((f) => !f.retired);
    for (const f of offered) if (/cover/i.test(f.say)) expect(f.def, f.say).toBe("elec.exposed");
    expect(offered.find((f) => f.def === "elec.damaged")!.say).not.toMatch(/cover/i);
    expect(offered.find((f) => f.def === "elec.exposed")!.fix).toMatch(/new cover/);
  }
});

test("the home page names what its house shows", () => {
  const spots = houseSpots(), alarm = spots.find((s) => s.id === "smoke-place")!, outlet = spots.find((s) => s.id === "outlets")!;
  expect(alarm.look).not.toMatch(/wire/);
  expect(outlet.fault).toMatchObject({ severity: "life", say: "A cover is missing, a gap is wider than half an inch, or a wire shows" });
  expect(letterLines.map((l) => [l.line, l.severity])).toContainEqual(["Bath: toilet loose at base", "moderate"]);
});
