import { expect, test } from "vitest";
import { db } from "@/server/db";
import { Browser } from "./helpers";

test("a contact message is kept, checked and limited", async () => {
  const b = new Browser(), good = { name: "Pat\r\nBcc: x@example.com", email: "pat@example.com", message: "A rule looks wrong." };
  expect((await b.post("/api/contact", { ...good, email: "nope" })).status).toBe(400);
  expect((await b.post("/api/contact", good)).status).toBeLessThan(300);
  const m = db().prepare("select to_address, subject, body from outbox order by id desc").get() as { to_address: string; subject: string; body: string };
  expect(m.to_address).toBe("owner@example.com");
  expect(m.subject).not.toMatch(/[\r\n]/);
  expect(m.body).toContain("A rule looks wrong.");
  const codes: number[] = [];
  for (let i = 0; i < 6; i++) codes.push((await b.post("/api/contact", good)).status);
  expect(codes.at(-1)).toBe(429);
  const other = new Browser(); other.origin = "https://evil.example.com";
  expect((await other.post("/api/contact", good)).status).toBe(403);
});
