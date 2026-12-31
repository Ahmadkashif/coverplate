// The photo report as a PDF, for the file or to send on.
import { PDFDocument, type PDFFont, type PDFImage, rgb, StandardFonts } from "pdf-lib";
import { byTrade, type Severity, type Source, sources } from "../engine/index.ts";
import { repairsFrom } from "../engine/repairs.ts";
import { countLine, dayAt, DECIDES, madeWith, niceDate, reportHeadline, SEVERITY, WHO_MARKED } from "./words.ts";
import { type Found, reportOf } from "./found.ts";
import { answersOf, photoFile, type Place } from "./homes.ts";
import type { HomeRow, WalkRow } from "./types.ts";

const ink = rgb(0.1, 0.16, 0.18), soft = rgb(0.32, 0.38, 0.4), tape = rgb(0.09, 0.4, 0.68), line = rgb(0.8, 0.83, 0.8), green = rgb(0.11, 0.35, 0.2);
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
  const { result, open, repaired, dates, here } = reportOf(ws.data, home, walk), says = reportHeadline(result, open, repaired);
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
  text(`Walked on ${niceDate(walk.walked_on)}${who ? ` by ${who}` : ""}${walk.finished_at ? "" : ". Not finished"}`, { size: 11, c: soft, gap: 1 });
  text(`Repairs as they stood on ${dayAt(new Date().toISOString(), home.zone)}`, { size: 11, c: soft, gap: 8 });
  text(says.title, { size: 16, font: bold, c: open.some((f) => f.likelyFail) ? color.life : ink });
  text(says.text, { size: 11, gap: 6 });
  if (result.findings.length) text([countLine("Open", open), countLine("Marked as repaired", repaired)].join(". ") + ".", { size: 11, font: bold, gap: 4 });
  if (repaired.length) text(WHO_MARKED, { size: 11, gap: 6 });
  text(DECIDES, { size: 9.5, c: soft, gap: 4 });
  rule();

  const repairs = repairsFrom(open);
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
  }

  // The same photo can stand under two findings, so each one is put in the file once.
  const kept = new Map<string, PDFImage | string>();
  const picture = async (id: string) => {
    let im = kept.get(id);
    if (!im) {
      if (!here.has(id)) im = "Photo not received yet";
      // A copy, because Node keeps small files in one shared block of memory, and the PDF library reads that block from its start.
      else try { const p = photoFile(ws, id), bytes = new Uint8Array(p.data); im = p.type === "image/png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes); } catch { im = "This photo can't be shown here. Open it in the app."; }
      kept.set(id, im);
    }
    return im;
  };
  const wide = (W - 2 * M - 12) / 2;
  type Cell = { im: PDFImage | string; under?: string } | null;
  const cell = async (id: string | undefined, none: string): Promise<Cell> => (id ? { im: await picture(id), under: dates[id] } : none ? { im: none } : null);
  const row = (cells: Cell[]) => {
    const sized = cells.map((c) => { if (!c || typeof c.im === "string") return { c, w: 0, h: 14 }; const k = Math.min(wide / c.im.width, 210 / c.im.height); return { c, w: c.im.width * k, h: c.im.height * k }; });
    const h = Math.max(...sized.map((x) => x.h)), under = cells.some((c) => c?.under) ? 14 : 0;
    room(h + under + 8);
    sized.forEach(({ c, w, h: own }, n) => {
      if (!c) return;
      const x: number = M + n * (wide + 12), size = 9;
      if (typeof c.im === "string") page.drawText(c.im, { x, y: y - 11, size, font: normal, color: soft }); else page.drawImage(c.im, { x, y: y - own, width: w, height: own });
      if (c.under) page.drawText(plain(normal, c.under), { x, y: y - own - 11, size, font: normal, color: soft });
    });
    y -= h + under + 8;
  };
  const finding = async (f: Found) => {
    const pair = f.done || f.after.length > 0, before = f.photos;
    room(before.length || f.after.length ? 320 : 90);
    text(`${f.placeName}: ${f.say}`, { size: 11.5, font: bold, gap: 1 });
    text(`${f.done ? `Repaired. ${f.marked}` : "Open."}`, { size: 10, font: bold, c: f.done ? green : ink, gap: 1 });
    text(`${SEVERITY[f.severity].name}${f.local ? `, under ${f.local} rules` : ""}`, { size: 9.5, font: bold, c: color[f.severity], gap: 1 });
    text(`Checklist wording, ${f.item}: "${f.official}"`, { size: 9, c: soft, gap: 2 });
    if (f.note) text(`Note: ${f.note}`, { gap: 2 });
    if (pair) {
      room(40);
      ["Before", "After"].forEach((t, n) => page.drawText(t, { x: M + n * (wide + 12), y: y - 10, size: 10, font: bold, color: ink })); y -= 16;
      for (let i = 0; i < Math.max(1, before.length, f.after.length); i++) row([await cell(before[i], i ? "" : "No photo from before the repair."), await cell(f.after[i], i ? "" : "No photo from after the repair.")]);
      if (f.after.length && f.rooms.length) text(`The after photos are from one repair that covers ${f.rooms.join(", ")}.`, { size: 9, c: soft });
    } else for (let i = 0; i < before.length; i += 2) row([await cell(before[i], ""), await cell(before[i + 1], "")]);
    rule();
  };
  const group = async (title: string, items: Found[], first?: string) => {
    if (!items.length) return;
    page = pdf.addPage([W, H]); y = H - M;
    head(title); if (first) text(first, { gap: 8 });
    for (const f of items) await finding(f);
  };
  await group(countLine("Open", open), open);
  await group(countLine("Marked as repaired", repaired), repaired, WHO_MARKED);
  const list = (title: string, items: string[]) => { if (!items.length) return; head(title); for (const t of items) text(t, { gap: 1 }); y -= 4; };
  list("Couldn't be checked", result.cant.map((c) => `${c.placeName}: ${c.ask}${c.note ? ` (${c.note})` : ""}`));
  list("Not answered", result.open.map((c) => `${c.placeName}: ${c.ask}`));
  head("Where the rules come from");
  for (const s of new Set<string>(["checklist", ...result.findings.map((f) => f.source)])) { const from: Source = sources[s]!; text(`${from.title}. ${from.publisher}. Dated ${from.date}, read ${from.read}. ${from.url}`, { size: 8.5, c: soft }); }

  const pages = pdf.getPages();
  pages.forEach((p, i) => p.drawText(plain(normal, `${home.name.slice(0, 60)}, ${walk.walked_on}. Page ${i + 1} of ${pages.length}. ${madeWith}`), { x: M, y: 28, size: 8, font: normal, color: soft }));
  return new Uint8Array(await pdf.save());
}
