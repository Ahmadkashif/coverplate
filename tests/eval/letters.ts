// Scores the letter matcher against plain word overlap with HUD's text. Run: node tests/eval/letters.ts
import { deficiencies, matchLine } from "../../src/engine/index.ts";
import { lines } from "./letter-lines.ts";
const plain = (t: string) => new Set(t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
export function overlap(line: string): string[] {
  const q = plain(line);
  return deficiencies.map((d) => { const w = plain(`${d.item} ${d.text}`); const n = [...q].filter((x) => w.has(x)).length; return { id: d.id, s: n / Math.sqrt(w.size || 1) }; })
    .sort((a, b) => b.s - a.s || a.id.localeCompare(b.id)).slice(0, 5).map((x) => x.id);
}
export function score(set: "tune" | "test") {
  const L = lines.filter((l) => l.set === set);
  const hits = (f: (t: string) => string[], k: number) => L.filter((l) => f(l.text).slice(0, k).some((id) => l.accept.includes(id))).length;
  const ours = (t: string) => matchLine(t).map((m) => m.def);
  return { n: L.length, ours1: hits(ours, 1), ours5: hits(ours, 5), plain1: hits(overlap, 1), plain5: hits(overlap, 5) };
}
if (process.argv[1]?.endsWith("letters.ts")) {
  const set = (process.argv[2] ?? "tune") as "tune" | "test";
  console.log(set, score(set));
  if (process.argv[3]) for (const l of lines.filter((l) => l.set === set)) { const m = matchLine(l.text).map((x) => x.def); if (!l.accept.includes(m[0] ?? "")) console.log(l.text, "|", l.accept[0], "|", m.slice(0, 5).join(" ")); }
}
