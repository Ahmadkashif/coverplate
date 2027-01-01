import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { Browser, type Person, signUp } from "./helpers";
import { rows, walked } from "./made";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp();
  const { repairId, photoId } = await walked(p);
  const { id } = await p.ok("POST", "/api/handovers", { name: "Sam", message: "", repairIds: [repairId] });
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "handover", id, do: what, ...extra });
  const token = tokenIn((await ask("make")).link.url);
  return { p, id, repairId, photoId, ask, token };
}
const answer = (token: string, repairId = "some-repair-id", b = new Browser()) => b.post(`/api/shared/${token}`, { repairId, done: true });
const name = (token: string) => openShare<{ name: string }>(token, "handover", "10.9.9.9").row.name;

test("a helper without an account sees and changes only their own repairs", async () => {
  const { p, token, repairId, photoId } = await shared();
  const other = await walked(p, "Oak");
  expect(token).toMatch(/^[\w-]{22}$/);
  expect(name(token)).toBe("Sam");
  expect((await answer(token, repairId)).status).toBe(200);
  expect((await answer(token, other.repairId)).status).toBe(404);
  const b = new Browser();
  expect((await b.get(`/api/shared/${token}/photos/${photoId}`)).status).toBe(200);
  expect((await b.get(`/api/shared/${token}/photos/${other.photoId}`)).status).toBe(404);
  expect((await rows(p, "repair")).map((r) => [r.id === repairId, r.status, r.done_by]).sort()).toEqual([[false, "open", null], [true, "done", "Sam (by link)"]]);
  expect(db().prepare("select user_name from audit where workspace_id = ? and action = 'repair.done'").get(p.ws)).toEqual({ user_name: "Sam (by link)" });
});

test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared();
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token, repairId } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect([(await answer(token, repairId)).status, (await answer(second, repairId)).status]).toEqual([404, 200]);
  expect((await ask("stop")).link).toBeNull();
  expect((await answer(second, repairId)).status).toBe(404);
  const third = tokenIn((await ask("make")).link.url);
  expect([token, second]).not.toContain(third);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect((await answer(third, repairId)).status).toBe(404);
  expect(() => name(third)).toThrow("does not work any more");
});

test("extending keeps the address", async () => {
  const { ask, token } = await shared();
  const { link } = await ask("extend", { days: 400 });
  expect(tokenIn(link.url)).toBe(token);
  expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});

test("a link stops when its record or workspace is deleted", async () => {
  const { p, id, token, repairId } = await shared();
  await p.ok("DELETE", `/api/handovers/${id}`);
  expect((await rows(p, "repair")).map((r) => r.handover_id)).toEqual([null]);
  expect((await answer(token, repairId)).status).toBe(404);
  const other = await shared();
  await other.p.ok("POST", "/api/auth/organization/delete", { organizationId: other.p.ws });
  expect((await answer(other.token, other.repairId)).status).toBe(404);
});

test("nobody can make, stop or see a link to another workspace's record", async () => {
  const { id, token, repairId } = await shared();
  const b: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "handover", id, do: what })).status]).toEqual([what, 404]);
  expect((await answer(token, repairId)).status).toBe(200);
});

test("only listed tables can be shared, and a link opens only its own kind", async () => {
  const { p, token } = await shared();
  for (const kind of ["file", "user", "audit", "home", "repair"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});

test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared();
  process.env.AUTH_SECRET = "another secret that is long enough to use";
  try {
    expect(name(token)).toBe("Sam");
    const now = tokenIn((await ask("make")).link.url);
    expect(now).not.toBe(token);
    expect(name(now)).toBe("Sam");
    expect(() => name(token)).toThrow();
  } finally { delete process.env.AUTH_SECRET; }
});

test("changes are limited by link, guesses by address, and other sites can't answer", async () => {
  const { token, repairId } = await shared();
  const evil = new Browser();
  evil.origin = "https://evil.example.com";
  expect((await answer(token, repairId, evil)).status).toBe(403);
  // A real day's work fits: more than the kit's 30 an hour.
  for (let i = 0; i < 40; i++) expect((await answer(token, repairId)).status).toBe(200);
  db().prepare("update hit set count = 300 where key like 'helper:%'").run();
  expect((await answer(token, repairId)).status).toBe(429);
  const one = new Browser();
  const guesses: number[] = [];
  for (let i = 0; i < 121; i++) guesses.push((await answer("A".repeat(22), repairId, one)).status);
  expect([guesses[0], guesses.at(-1)]).toEqual([404, 429]);
});

test("no advice that a helper gets says that the home is in a housing program", async () => {
  const { readFileSync } = await import("node:fs"), { forHelper } = await import("@/product/homes");
  const all = [...readFileSync("src/engine/data/checks.ts", "utf8").matchAll(/fix: "([^"]+)"/g)].map((m) => m[1]!), tells = /voucher|\bHUD\b|housing|inspect|NSPIRE|section 8/i;
  expect(all.length).toBeGreaterThan(100); expect(all.filter((x) => tells.test(x))).not.toEqual([]);
  expect(all.map(forHelper).filter((x) => tells.test(x))).toEqual([]);
});
