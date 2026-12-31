// The photo report as a PDF, for the file or to send on.
import { PDFDocument, type PDFFont, type PDFImage, rgb, StandardFonts } from "pdf-lib";
import { byTrade, type Severity, type Source, sources } from "../engine/index.ts";
import { repairsFrom } from "../engine/repairs.ts";
import { DECIDES, headline, madeWith, niceDate, SEVERITY } from "./words.ts";
import { answersOf, photoFile, type Place, resultOf } from "./homes.ts";
import type { HomeRow, WalkRow } from "./types.ts";

const ink = rgb(0.1, 0.16, 0.18), soft = rgb(0.32, 0.38, 0.4), tape = rgb(0.09, 0.4, 0.68), line = rgb(0.8, 0.83, 0.8);
const color: Record<Severity, ReturnType<typeof rgb>> = { life: rgb(0.69, 0.12, 0.1), severe: rgb(0.6, 0.27, 0), moderate: rgb(0.42, 0.34, 0), low: soft };
const W = 612, H = 792, M = 48;

/** The PDF's built-in letters cover Western Europe. Accents outside that are dropped, and other scripts show as "?". */
export function plain(font: PDFFont, text: string): string {
  return [...text.normalize("NFC").replace(/\s+/g, " ")].map((c) => {
    for (const t of [c, c.normalize("NFD").replace(/\p{M}/gu, "")]) { try { font.encodeText(t); if (t) return t; } catch { /* next */ } }
    return "?";
  }).join("");
}

export async function reportPdf(ws: Pick<Place, "id" | "data">, home: HomeRow, walk: WalkRow): Promise<Uint8Array<ArrayBuffer>> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const result = resultOf(walk), says = headline(result);
  pdf.setTitle(`${home.name}, walk of ${walk.walked_on}`); pdf.setCreator(madeWith); pdf.setProducer(madeWith); pdf.setLanguage("en-US");
  let page = pdf.addPage([W, H]), y = H - M;
  const room = (h: number) => { if (y - h < M + 20) { page = pdf.addPage([W, H]); y = H - M; } };
  const text = (t: string, { size = 10, font = normal, c = ink, x = M, gap = 3, width = W - M - x }: { size?: number; font?: PDFFont; c?: ReturnType<typeof rgb>; x?: number; gap?: number; width?: number } = {}) => {
    const lines: string[] = [];
    let row = "";
    for (let word of plain(font, t).split(" ")) {
      while (font.widthOfTextAtSize(word, size) > width) { let n = word.length; while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > width) n--; if (row) lines.push(row); lines.push(word.slice(0, n)); word = word.slice(n); row = ""; }
      const next = row ? `${row} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width) { lines.push(row); row = word; } else row = next;
    }
    if (row) lines.push(row);
    for (const l of lines) { room(size * 1.35); y -= size * 1.05; page.drawText(l, { x, y, size, font, color: c }); y -= size * 0.3; }
    y -= gap;
  };
  const rule = () => { y -= 6; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: line }); y -= 10; };
  const head = (t: string) => { room(60); y -= 10; text(t, { size: 15, font: bold, gap: 5 }); };

  text(home.name, { size: 22, font: bold, gap: 2 });
  if (home.address) text(home.address, { size: 11, c: soft });
  const who = [...new Set(answersOf(walk).map((a) => a.by))].join(", ") || walk.started_by;
  text(`Walked on ${niceDate(walk.walked_on)}${who ? ` by ${who}` : ""}${walk.finished_at ? "" : ". Not finished"}`, { size: 11, c: soft, gap: 8 });
  text(says.title, { size: 16, font: bold, c: result.state === "likely-fail" ? color.life : ink });
  text(says.text, { size: 11, gap: 6 });
  text(DECIDES, { size: 9.5, c: soft, gap: 4 });
  rule();

  const repairs = repairsFrom(result.findings);
  if (repairs.length) {
    head("Repair list");
    for (const g of byTrade(repairs)) {
      room(50); text(g.name, { size: 12, font: bold, c: tape, gap: 2 });
      for (const r of g.repairs) {
        room(40);
        page.drawRectangle({ x: M, y: y - 11, width: 9, height: 9, borderWidth: 1, borderColor: ink });
        text(`${r.title}. ${r.places.map((p) => p.name).join(", ")}`, { font: bold, x: M + 18, gap: 0 });
        text(r.fix, { x: M + 18, gap: 0 });
        text(`${SEVERITY[r.severity].name}. ${SEVERITY[r.severity].clock}.`, { x: M + 18, size: 9, c: color[r.severity], gap: 7 });
      }
    }
    page = pdf.addPage([W, H]); y = H - M;
    head("What was found, with photos");
    for (const f of result.findings) {
      room(f.photos.length ? 290 : 90);
      text(`${f.placeName}: ${f.say}`, { size: 11.5, font: bold, gap: 1 });
      text(`${SEVERITY[f.severity].name}${f.local ? `, under ${f.local} rules` : ""}`, { size: 9.5, font: bold, c: color[f.severity], gap: 1 });
      text(`Checklist wording, ${f.item}: "${f.official}"`, { size: 9, c: soft, gap: 2 });
      if (f.note) text(`Note: ${f.note}`, { gap: 2 });
      const wide = (W - 2 * M - 12) / 2;
      const images: (PDFImage | null)[] = [];
      for (const id of f.photos) {
        try { const p = photoFile(ws, id); images.push(p.type === "image/png" ? await pdf.embedPng(p.data) : await pdf.embedJpg(p.data)); } catch { images.push(null); }
      }
      for (let i = 0; i < images.length; i += 2) {
        const pair = images.slice(i, i + 2).map((im) => { if (!im) return null; const k = Math.min(wide / im.width, 210 / im.height); return { im, w: im.width * k, h: im.height * k }; });
        const h = Math.max(14, ...pair.map((p) => p?.h ?? 0));
        room(h + 8);
        pair.forEach((p, n) => { const x: number = M + n * (wide + 12); if (p) page.drawImage(p.im, { x, y: y - p.h, width: p.w, height: p.h }); else page.drawText("Photo not received yet", { x, y: y - 11, size: 9, font: normal, color: soft }); });
        y -= h + 8;
      }
      rule();
    }
  }
  const list = (title: string, items: string[]) => { if (!items.length) return; head(title); for (const t of items) text(t, { gap: 1 }); y -= 4; };
  list("Couldn't be checked", result.cant.map((c) => `${c.placeName}: ${c.ask}${c.note ? ` (${c.note})` : ""}`));
  list("Not answered", result.open.map((c) => `${c.placeName}: ${c.ask}`));
  head("Where the rules come from");
  for (const s of new Set<string>(["checklist", ...result.findings.map((f) => f.source)])) { const from: Source = sources[s]!; text(`${from.title}. ${from.publisher}. Dated ${from.date}, read ${from.read}. ${from.url}`, { size: 8.5, c: soft }); }

  const pages = pdf.getPages();
  pages.forEach((p, i) => p.drawText(plain(normal, `${home.name.slice(0, 60)}, ${walk.walked_on}. Page ${i + 1} of ${pages.length}. ${madeWith}`), { x: M, y: 28, size: 8, font: normal, color: soft }));
  return new Uint8Array(await pdf.save());
}
