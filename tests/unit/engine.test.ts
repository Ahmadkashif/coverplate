import { expect, test } from "vitest";
import {
  type Answer, type Profile, addDays, answerKey, byTrade, checks, costs, credit, deadline, deficiencies, endOfDay, heatSeason, judge, leadApplies, localRules, matchLine,
  mergeAnswers, needsPermanentHeat, paymentStops, placesFor, planWalk, repairsFrom, sources, splitLetter,
} from "@/engine/index";
import { score } from "../eval/letters";

const home: Profile = {
  building: "house", bedrooms: 3, bathrooms: 1, levels: 1, yearBuilt: 1965, childUnder6: true, programme: "hcv", fuelBurning: true, fireplace: false, garage: "none",
  dryer: "electric", waterHeater: "gas", airConditioning: true, basement: false, callForAid: false, sprinklers: false, extinguisher: false, elevator: false, trashChute: false,
  fireEscape: false, fence: false, parkingLot: false, retainingWall: false, state: "PA",
};
const everything: Profile = {
  ...home, building: "multi", bathrooms: 2, levels: 3, fireplace: true, garage: "attached", basement: true, callForAid: true, sprinklers: true, extinguisher: true,
  elevator: true, trashChute: true, fireEscape: true, fence: true, parkingLot: true, retainingWall: true, dryer: "gas",
};
const WINTER = "2027-01-15", SUMMER = "2026-07-15";
const answer = (placeId: string, checkId: string, faults: string[] = [], more: Partial<Answer> = {}): Answer =>
  ({ placeId, checkId, state: faults.length ? "problem" : "ok", faults, note: "", photos: [], at: "2026-12-31T10:00:00.000Z", by: "Sam", ...more });
const allOk = (p: Profile, date = WINTER, local = "hud") => planWalk(p, date, local).flatMap((pl) => pl.checks.map((c) => answer(pl.id, c.id)));
const withFault = (p: Profile, placeId: string, checkId: string, ...faults: string[]) => [...allOk(p).filter((a) => answerKey(a.placeId, a.checkId) !== answerKey(placeId, checkId)), answer(placeId, checkId, faults)];

// The rule table

test("the table holds every row of the form, once", () => {
  expect(deficiencies).toHaveLength(206);
  expect(new Set(deficiencies.map((d) => d.id)).size).toBe(206);
  for (const d of deficiencies) expect(Object.keys(d.severity).length, d.id).toBeGreaterThan(0);
});

test("life-threatening items are the ones on HUD's Table 65", () => {
  // Typed from Table 65 by item, with the number of conditions it lists under each.
  const table65: Record<string, number> = {
    "Call-For-Aid System": 2, "Carbon Monoxide": 3, Chimney: 2, "Clothes Dryer Exhaust Ventilation": 5, "Door - Entry": 1, "Door - Fire": 1, Egress: 3,
    "Electrical - Conductor, Outlet, and Switch": 3, "Electrical - Service Panel": 1, "Exit Sign": 1, "Fire Escape": 1, "Fire Extinguisher": 3, "Flammable and Combustible Item": 1,
    Guardrail: 2, HVAC: 4, "Leak - Gas/Oil": 1, "Mold-Like Substance": 1, "Smoke Alarm": 3, "Sprinkler Assembly": 4, Structure: 1, Toilet: 1, "Water Heater": 2,
  };
  const ours: Record<string, number> = {};
  for (const d of deficiencies) if (Object.values(d.severity).includes("life")) ours[d.item] = (ours[d.item] ?? 0) + 1;
  expect(ours).toEqual(table65);
});

test("every fault, local change and source points at something real", () => {
  const ids = new Set([...deficiencies, ...localRules.flatMap((r) => r.adds)].map((d) => d.id));
  for (const c of checks) { for (const f of c.faults) expect(ids.has(f.def), f.def).toBe(true); for (const programme of ["hcv", "pbv"] as const) for (const s of typeof c.source === "function" ? c.source({ ...home, programme }) : [c.source ?? []].flat()) expect(sources[s], c.id).toBeDefined(); }
  for (const r of localRules) { expect(sources[r.source]).toBeDefined(); for (const c of r.changes) expect(ids.has(c.def)).toBe(true); }
  expect(new Set(checks.map((c) => c.id)).size).toBe(checks.length);
  for (const [k, s] of Object.entries(sources)) { expect(s.id).toBe(k); expect(s.url).toMatch(/^https:/); }
});

/** def+area pairs that some home, in some season, can be asked about. */
const reach = (homes: Profile[], local = "hud") => new Set(homes.flatMap((p) => [WINTER, SUMMER].flatMap((d) => planWalk(p, d, local).flatMap((pl) => pl.checks.flatMap((c) => c.faults.map((f) => `${f.def}@${pl.area}`))))));
const variety: Profile[] = [everything, { ...everything, bathrooms: 1, dryer: "electric" }, { ...everything, childUnder6: false }, { ...everything, garage: "detached" }];

test("no item on HUD's form is out of reach", () => {
  const got = new Set([...reach(variety)].map((x) => x.split("@")[0]));
  expect(deficiencies.filter((d) => !got.has(d.id)).map((d) => d.id)).toEqual([]);
});

test("every item that can fail the home itself is asked about inside it", () => {
  const got = reach(variety);
  const missed = deficiencies.filter((d) => d.severity.unit && d.severity.unit !== "low" && !got.has(`${d.id}@unit`)).map((d) => d.id);
  expect(missed).toEqual([]);
});

test("every local rule is reachable where it applies, and nowhere else", () => {
  for (const r of localRules) {
    const got = new Set([...reach([...variety, { ...everything, airConditioning: false }], r.id)].map((x) => x.split("@")[0]));
    for (const d of r.adds) expect(got.has(d.id), d.id).toBe(true);
  }
  expect([...reach(variety)].filter((x) => x.startsWith("local."))).toEqual([]);
});

// Which questions apply

test("a home only gets questions that fit it", () => {
  const ids = (p: Profile, d = WINTER) => new Set(planWalk(p, d).flatMap((pl) => pl.checks.map((c) => c.id)));
  const plain = ids({ ...home, childUnder6: false, fuelBurning: false, waterHeater: "electric", dryer: "none", airConditioning: false });
  for (const c of ["paint-lead", "co", "gas-smell", "dryer", "ac", "elevator", "fire-door", "sprinklers", "fence", "furnace"]) expect(plain.has(c), c).toBe(false);
  for (const c of ["smoke-place", "gfci", "handrail", "outside-paint"]) expect(plain.has(c), c).toBe(true);
  expect(ids({ ...home, state: "HI" }).has("heat")).toBe(false);
  // Any one of these alone brings the carbon monoxide question.
  const bare = { ...home, fuelBurning: false, waterHeater: "electric", dryer: "none" } as Profile;
  for (const x of [{ fuelBurning: true }, { fireplace: true }, { garage: "attached" }, { waterHeater: "gas" }, { dryer: "gas" }] as Partial<Profile>[]) expect(ids({ ...bare, ...x }).has("co"), JSON.stringify(x)).toBe(true);
  expect(ids({ ...bare, garage: "detached" }).has("co")).toBe(false);
});

test("a lead question says the home is old only when the owner gave the year, and names the rule for its programme", () => {
  const lead = (p: Partial<Profile>) => planWalk({ ...home, ...p }, WINTER).flatMap((x) => x.checks).filter((c) => c.trade === "lead");
  for (const id of ["paint-lead", "outside-paint-lead"]) {
    const old = lead({ yearBuilt: 1965 }).find((c) => c.id === id)!, unknown = lead({ yearBuilt: null }).find((c) => c.id === id)!;
    expect(old.how).toMatch(/^This home was built before 1978, so old paint may hold lead\. Check /);
    expect(unknown.how).toMatch(/^We don't know the year this home was built\. If it was before 1978, old paint may hold lead\. Check /);
    expect(unknown.how).not.toContain("This home was built before");
    expect(old.sources).toEqual(["leadyear", "leadchild", "leadsize"]);
    expect(lead({ programme: "pbv", childUnder6: false }).find((c) => c.id === id)!.sources).toEqual(["leadyear", "leadproject", "leadsize"]);
  }
  for (const c of lead({ yearBuilt: 1965 })) for (const s of c.sources) expect(sources[s]!.publisher).toBe("Code of Federal Regulations");
  expect(sources.leadyear!.title).toContain("35.110,");
  expect(sources.leadchild!.title).toContain("35.1200,");
});

test("a studio is still asked about lead, and is told how the rule and the law treat it", () => {
  const lead = (p: Partial<Profile>) => planWalk({ ...home, bedrooms: 0, ...p }, WINTER).flatMap((x) => x.checks).filter((c) => c.trade === "lead");
  const child = lead({ childUnder6: true }), none = lead({ childUnder6: false, programme: "pbv" });
  for (const some of [child, none]) { expect(new Set(some.map((c) => c.id))).toEqual(new Set(["paint-lead", "outside-paint-lead"])); for (const c of some) expect(c.sources).toContain("leadlaw"); }
  for (const c of child) expect(c.how).toContain("the law covers them when a child under 6 lives there, or will.");
  for (const c of none) { expect(c.how).toContain("leaves out homes without a bedroom. We ask anyway"); expect(c.how).not.toContain("child"); }
  for (const c of lead({ bedrooms: 1 })) { expect(c.how).not.toContain("without a bedroom"); expect(c.sources).not.toContain("leadlaw"); }
});

test("a line of sources names each document, and a shared publisher once", () => {
  expect(credit(["leadyear", "leadsize"])).toBe(`${sources.leadyear!.title}; ${sources.leadsize!.title}, Code of Federal Regulations`);
  expect(credit(["checklist", "standards"])).toBe(`${sources.checklist!.title}, ${sources.checklist!.publisher}; ${sources.standards!.title}, ${sources.standards!.publisher}`);
  const from = (id: string) => planWalk({ ...home, dryer: "gas", sprinklers: true, extinguisher: true }, WINTER).flatMap((x) => x.checks).find((c) => c.id === id)!.sources;
  for (const id of ["heat", "sprinklers", "extinguisher", "window"]) expect(from(id), id).toEqual(["checklist", "standards"]);
  for (const id of ["dryer", "water-heater-gas", "stored-fuel"]) expect(from(id), id).toEqual(["sandiego", "checklist"]);
  expect(from("smoke-works")).toEqual(["checklist", "notice"]);
});

test("lead questions follow the year, the child and the programme", () => {
  expect(leadApplies(home)).toBe(true);
  expect(leadApplies({ ...home, yearBuilt: 1977 })).toBe(true);
  expect(leadApplies({ ...home, yearBuilt: 1978 })).toBe(false);
  expect(leadApplies({ ...home, yearBuilt: null })).toBe(true);
  expect(leadApplies({ ...home, childUnder6: false })).toBe(false);
  expect(leadApplies({ ...home, childUnder6: false, programme: "pbv" })).toBe(true);
});

test("the cold season turns on October 1 and off after March 31", () => {
  expect(["2026-09-30", "2026-10-01", "2027-03-31", "2027-04-01"].map(heatSeason)).toEqual([false, true, true, false]);
  const heat = (d: string) => planWalk(home, d).find((p) => p.id === "living")!.checks.find((c) => c.id === "heat")!.faults.map((f) => f.def);
  expect(heat("2027-03-31")).toEqual(["heat.winter-out-or-cold", "heat.winter-cool"]);
  expect(heat("2027-04-01")).toEqual(["heat.summer-out"]);
  expect(needsPermanentHeat({ ...home, state: "pr" })).toBe(false);
});

test("odd homes still get a sane list of places", () => {
  expect(placesFor({ ...home, bedrooms: 0, bathrooms: 0, levels: 0 }).filter((p) => ["bedroom", "bathroom", "hall"].includes(p.kind)).map((p) => p.name)).toEqual(["Hallway", "Bathroom"]);
  expect(placesFor({ ...home, bedrooms: 99, bathrooms: 99, levels: 99 }).length).toBeLessThan(35);
  const ids = placesFor(everything).map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);
});

// Results

test("an untouched walk is unfinished and says how much is left", () => {
  const r = judge(home, [], WINTER);
  expect(r.state).toBe("unfinished");
  expect(r.open).toHaveLength(r.total);
});

test("nothing found is never called a pass", () => {
  const r = judge(home, allOk(home), WINTER);
  expect([r.state, r.checked, r.open.length]).toEqual(["nothing-found", r.total, 0]);
  expect(JSON.stringify(checks) + JSON.stringify(localRules)).not.toMatch(/will pass|guarantee/i);
});

test("a low item is a note and does not fail the home", () => {
  const r = judge(home, withFault(home, "kitchen", "kitchen-sink", "sink.splash"), WINTER);
  expect([r.state, r.findings[0]!.severity, r.findings[0]!.likelyFail]).toEqual(["notes-only", "low", false]);
});

test("can't check stays on the report and keeps the walk unfinished", () => {
  const a = allOk(home); a[0]!.state = "cant"; a[0]!.note = "Locked";
  const r = judge(home, a, WINTER);
  expect([r.state, r.cant.length, r.cant[0]!.note]).toEqual(["unfinished", 1, "Locked"]);
});

test("a problem with no fault picked counts as unanswered", () => {
  const a = allOk(home); a[0]!.state = "problem";
  expect(judge(home, a, WINTER).open).toHaveLength(1);
});

test("severity depends on the area, as in HUD's columns", () => {
  const sev = (placeId: string) => judge(everything, [answer(placeId, placeId === "outside" ? "yard-water" : "laundry-water", ["water.plumbing"])], WINTER).findings[0]!.severity;
  expect([sev("laundry"), sev("outside")]).toEqual(["moderate", "low"]);
});

test("the only toilet matters more than one of two", () => {
  const faults = (p: Profile) => planWalk(p, WINTER).find((x) => x.kind === "bathroom")!.checks.find((c) => c.id === "toilet")!.faults.map((f) => f.def);
  expect(faults(home)).toEqual(expect.arrayContaining(["toilet.only-missing", "toilet.only-broken"]));
  expect(faults(home)).not.toContain("toilet.other-broken");
  expect(faults({ ...home, bathrooms: 2 })).not.toContain("toilet.only-broken");
});

test("a local rule changes the severity and shows both", () => {
  const a = [answer("bathroom-1", "toilet", ["toilet.only-broken"])];
  expect(judge(home, a, WINTER).findings[0]).toMatchObject({ severity: "severe", source: "checklist" });
  expect(judge(home, a, WINTER, "san-bernardino").findings[0]).toMatchObject({ severity: "life", hudSeverity: "severe", source: "sanbernardino" });
  expect(judge(home, a, WINTER, "no-such-place").findings[0]!.severity).toBe("severe");
});

test("answers that no longer fit the home are ignored, not shown", () => {
  expect(judge(home, [answer("bedroom-9", "window", ["window.not-secure"]), answer("kitchen", "nonsense", ["x"]), answer("kitchen", "stove", ["smoke.missing"])], WINTER).findings).toEqual([]);
});

// Repairs

test("the same fault in three rooms is one job", () => {
  const a = ["bedroom-1", "bedroom-2", "living"].map((p) => answer(p, "smoke-works", ["smoke.silent"], { photos: [p], note: `note ${p}` }));
  const r = repairsFrom(judge(home, a, WINTER).findings);
  expect(r).toHaveLength(1);
  expect(r[0]!.places.map((p) => p.id).sort()).toEqual(["bedroom-1", "bedroom-2", "living"]);
});

test("jobs are grouped by trade, most serious first, and only typed costs are added", () => {
  const a = [answer("kitchen", "stove", ["cook.burner"]), answer("kitchen", "outlets", ["elec.exposed"]), answer("kitchen", "storage", ["storage.broken"])];
  const groups = byTrade(repairsFrom(judge(home, a, WINTER).findings));
  expect(groups.map((g) => [g.name, g.repairs.length])).toEqual([["Electrician", 1], ["Handyman", 2]]);
  expect(costs([{ cents: 1999 }, { cents: null }, { cents: 1 }])).toEqual({ cents: 2000, missing: 1 });
});

// Deadlines

const NY = "America/New_York";
test("life-threatening is 24 hours to the minute, even when clocks change", () => {
  const d = deadline("life", "2027-03-13T15:30:00-05:00", NY, new Date("2027-03-14T12:00:00Z"));
  expect(d).toMatchObject({ due: "2027-03-14T20:30:00.000Z", kind: "24-hours", overdue: false, hoursLeft: 8 });
  expect(deadline("life", "2027-03-13T15:30:00-05:00", NY, new Date("2027-03-14T20:30:01Z")).overdue).toBe(true);
});

test("others are 30 calendar days, to the end of the day where the home is", () => {
  const d = deadline("severe", "2027-02-10T23:30:00-05:00", NY, new Date("2027-02-11T00:00:00Z"));
  expect(d.due).toBe("2027-03-13T04:59:59.999Z"); // March 12, one day before clocks change
  expect(deadline("moderate", "2027-02-20T10:00:00-05:00", NY, new Date()).due).toBe("2027-03-23T03:59:59.999Z"); // March 22, after they change
  expect(deadline("low", "2027-02-10T10:00:00Z", NY, new Date()).due).toBeNull();
  expect(() => deadline("severe", "soon", NY, new Date())).toThrow("not valid");
});

test("an extension moves 30 days, never 24 hours, and never shortens", () => {
  const n = "2027-02-10T12:00:00-05:00", now = new Date("2027-02-11T00:00:00Z");
  expect(deadline("severe", n, NY, now, "2027-04-01")).toMatchObject({ kind: "extended", due: "2027-04-02T03:59:59.999Z" });
  expect(deadline("severe", n, NY, now, "2027-02-15").kind).toBe("30-days");
  expect(deadline("life", n, NY, now, "2027-04-01").kind).toBe("24-hours");
});

test("end of day works on both clock-change days and far zones", () => {
  expect(endOfDay("2027-03-14", NY).toISOString()).toBe("2027-03-15T03:59:59.999Z");
  expect(endOfDay("2026-11-01", NY).toISOString()).toBe("2026-11-02T04:59:59.999Z");
  expect(endOfDay("2027-01-01", "Pacific/Guam").toISOString()).toBe("2027-01-01T13:59:59.999Z");
  expect(endOfDay("2027-01-01", "Pacific/Honolulu").toISOString()).toBe("2027-01-02T09:59:59.999Z");
  expect(addDays("2028-02-28", 2)).toBe("2028-03-01");
});

test("the payment stop is only given where the authority says when", () => {
  const due = "2027-12-13T04:59:59.999Z";
  expect(paymentStops(due, NY, "sonoma")).toBe("2028-01-01");
  expect(paymentStops("2027-03-13T04:59:59.999Z", NY, "rhode-island")).toBe("2027-04-01");
  expect(paymentStops(due, NY, "hud")).toBeNull();
});

// Two phones

test("the newest answer wins, whichever phone syncs first", () => {
  const a = answer("kitchen", "stove", [], { at: "2026-12-31T10:00:00.000Z", by: "Sam", photos: ["p1"] });
  const b = answer("kitchen", "stove", ["cook.burner"], { at: "2026-12-31T10:05:00.000Z", by: "Lee", photos: ["p2"] });
  const now = new Date("2026-12-31T11:00:00Z");
  const one = mergeAnswers([a], [b], now), two = mergeAnswers([b], [a], now);
  expect(one.answers).toEqual(two.answers);
  expect(one.answers[0]).toMatchObject({ by: "Lee", photos: ["p2", "p1"] });
  expect(one.replaced).toEqual([a]);
  expect(mergeAnswers(one.answers, [a, b], now).answers[0]!.photos.sort()).toEqual(["p1", "p2"]);
});

test("a tie gives the same result on both sides, and one person can take a photo off", () => {
  const a = answer("k", "c", [], { by: "Sam" }), b = answer("k", "c", ["x"], { by: "Lee" }), now = new Date("2027-01-01");
  expect(mergeAnswers([a], [b], now).answers).toEqual(mergeAnswers([b], [a], now).answers);
  const before = answer("k", "c", [], { photos: ["p1"] }), after = answer("k", "c", [], { photos: [], at: "2026-12-31T10:01:00.000Z" });
  expect(mergeAnswers([before], [after], now).answers[0]!.photos).toEqual([]);
});

test("a phone with a wrong clock can't win for ever", () => {
  const now = new Date("2026-12-31T11:00:00Z");
  const r = mergeAnswers([], [answer("k", "c", [], { at: "2099-01-01T00:00:00.000Z" })], now);
  expect(r.answers[0]!.at).toBe(now.toISOString());
});

// Letters

test("pasted letters split into items and keep wrapped lines together", () => {
  expect(splitLetter("1. Kitchen: outlet cover\n   cracked near sink\n2) Bedroom 2 - no smoke detector\r\n\n- Handrail loose\n---\n12")).toEqual(["Kitchen: outlet cover cracked near sink", "Bedroom 2 - no smoke detector", "Handrail loose"]);
});

test("nonsense matches nothing, and long input is safe", () => {
  expect(matchLine("Dear property owner, kind regards")).toEqual([]);
  expect(matchLine("")).toEqual([]);
  expect(matchLine("window ".repeat(5000)).length).toBeLessThanOrEqual(5);
});

test("the matcher beats plain word overlap on lines it was not tuned on", () => {
  const s = score("test");
  expect(s).toEqual({ n: 31, ours1: 27, ours5: 30, plain1: 15, plain5: 18 });
});
