// Two phones, or one phone and a laptop, can answer the same walk. Nothing is lost: the newest answer wins and photos are joined.
import type { Answer } from "./types.ts";
import { answerKey } from "./plan.ts";

const same = (a: Answer, b: Answer) => a.state === b.state && a.note === b.note && [...a.faults].sort().join() === [...b.faults].sort().join();

export function mergeAnswers(server: Answer[], incoming: Answer[], now: Date): { answers: Answer[]; replaced: Answer[] } {
  const out = new Map(server.map((a) => [answerKey(a.placeId, a.checkId), a]));
  const replaced: Answer[] = [];
  // A phone with its clock set ahead must not win for ever.
  const latest = now.toISOString();
  for (const raw of incoming) {
    const a = raw.at > latest ? { ...raw, at: latest } : raw;
    const key = answerKey(a.placeId, a.checkId), old = out.get(key);
    if (!old) { out.set(key, a); continue; }
    // Ties go the same way whichever side arrives first.
    const newer = a.at > old.at || (a.at === old.at && JSON.stringify([a.by, a.state, a.faults, a.note]) > JSON.stringify([old.by, old.state, old.faults, old.note]));
    const [win, lose] = newer ? [a, old] : [old, a];
    // Different people's photos are kept. One person taking a photo off again must stay possible.
    const photos = win.by === lose.by ? win.photos : [...new Set([...win.photos, ...lose.photos])];
    out.set(key, { ...win, photos });
    if (!same(win, lose)) replaced.push(lose);
  }
  return { answers: [...out.values()], replaced };
}
