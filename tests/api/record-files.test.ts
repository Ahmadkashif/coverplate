import { expect, test } from "vitest";
import { join, signUp } from "./helpers";
import { photoForm, rows, walked } from "./made";

test("a member can't delete the file of a photo in a finished walk or a finished repair", async () => {
  const o = await signUp(), m = await join(o), { walkId, photoId, repairId } = await walked(o);
  const after = (await o.ok("POST", `/api/repairs/${repairId}/photos`, photoForm())).photo.id as string;
  await o.ok("PATCH", `/api/repairs/${repairId}`, { done: true });
  expect((await rows(o, "walk"))[0]).toMatchObject({ id: walkId, finished_at: expect.any(String) });
  expect((await rows(o, "repair")).find((r) => r.id === repairId)).toMatchObject({ status: "done" });
  const photos = await rows(o, "photo");
  expect(photos.map((p) => p.id).sort()).toEqual([photoId, after].sort());
  for (const p of photos) {
    expect((await m.call("DELETE", `/api/files/${p.file_id}`)).status).toBe(409);
    expect((await o.get(`/api/photos/${p.id}`)).status).toBe(200);
  }
  expect(await rows(o, "photo")).toHaveLength(2);
});
