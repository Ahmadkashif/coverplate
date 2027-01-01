import { expect, test } from "vitest";
import { readFile } from "@/server/files";
import { signUp, upload } from "./helpers";

test("a stored file is read into memory of its own", async () => {
  // Node keeps small files side by side in one block. A library that opens `.buffer` would start in somebody else's file.
  // Only the first bytes of a JPEG, because only photos can be stored here.
  const p = await signUp(), ids: string[] = [], small = (n: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, n, n, n, n]);
  for (const n of [1, 2]) ids.push((await p.ok("POST", "/api/files", upload(`${n}.jpg`, small(n)))).file.id);
  for (const [i, id] of ids.entries()) {
    const { data } = readFile(p.ws, id);
    expect([...data]).toEqual([...small(i + 1)]);
    expect(Buffer.from(data.buffer).equals(data)).toBe(true);
  }
});
