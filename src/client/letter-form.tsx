"use client";
import { useState } from "react";
import { deficiencies } from "@/engine/data/deficiencies";
import { fromClock, toClock } from "@/engine/deadlines";
import { usualSeverity } from "@/engine/judge";
import { type Match, matchLine, splitLetter } from "@/engine/letter";
import { TRADES } from "@/engine/repairs";
import { tradeOf } from "@/engine/trade";
import type { Severity, Trade } from "@/engine/types";
import { SEVERITY } from "@/product/words";
import { Field, Form } from "./form";
import { send } from "./send";

type Line = { key: number; text: string; use: boolean; def: string; severity: Severity; trade: Trade; near: Match[] };
let keys = 0;
const texts = new Map(deficiencies.map((d) => [d.id, d]));

export function LetterForm({ homeId, rules, zone }: { homeId: string; rules: string; zone: string }) {
  const [pasted, setPasted] = useState("");
  const [lines, setLines] = useState<Line[] | null>(null);
  const [error, setError] = useState("");
  const read = (text: string): Line => {
    const near = matchLine(text, rules), best = near[0]?.def ?? "";
    return { key: keys++, text, use: near.length > 0, def: best, severity: usualSeverity(best, rules) ?? "moderate", trade: best ? tradeOf(best) : "handyman", near };
  };
  const set = (key: number, x: Partial<Line>) => setLines((all) => all!.map((l) => (l.key === key ? { ...l, ...x } : l)));

  if (!lines) return (
    <form className="wide" onSubmit={(e) => { e.preventDefault(); const got = splitLetter(pasted).map(read); if (!got.length) { setError("Paste or type at least one item from the letter."); return; } setError(""); setLines(got); }}>
      <p data-part="field"><label htmlFor="letter">What the letter says</label><textarea id="letter" rows={9} value={pasted} onChange={(e) => setPasted(e.target.value)} aria-describedby="letter-hint" /><small id="letter-hint">Copy it from the email or type it in, one problem on each line. The reading happens on your own device.</small></p>
      <p role="alert" className="error">{error}</p>
      <button type="submit">Read the letter</button>
    </form>
  );
  const used = lines.filter((l) => l.use);
  return (
    <Form className="wide" button={`Save ${used.length} ${used.length === 1 ? "repair" : "repairs"}`} action={async (v) => {
      if (!used.length) throw new Error("Tick at least one item to save.");
      await send(`/api/homes/${homeId}/letters`, { notifiedAt: fromClock(v.told!, zone), extendedTo: v.extendedTo || null, lines: used.map((l) => ({ text: l.text, def: l.def || null, severity: l.severity, trade: l.trade })) });
      window.location.assign(`/app/homes/${homeId}`);
    }}>
      <div className="two">
        <Field label="When were you told?" name="told" type="datetime-local" defaultValue={toClock(new Date(), zone)} hint="The clock starts here. Use the time on the email or letter." />
        <Field label="Later date they agreed to, if any" name="extendedTo" type="date" required={false} hint="Doesn't apply to 24-hour items." />
      </div>
      <h2>Check each line</h2>
      <p>These matches are suggestions. Compare them with your letter. If the letter gives a different deadline, the letter is right.</p>
      <ul className="lines">{lines.map((l, i) => (
        <li key={l.key} className={l.use ? "" : "off"}>
          <label className="tick"><input type="checkbox" checked={l.use} onChange={(e) => set(l.key, { use: e.target.checked })} /> <span>{l.use ? "Keep this line" : "Left out"}</span></label>
          <p data-part="field"><label htmlFor={`t${l.key}`}>Line {i + 1}</label><textarea id={`t${l.key}`} rows={2} maxLength={500} value={l.text} onChange={(e) => set(l.key, { text: e.target.value })} /></p>
          {l.use && <>
            <p data-part="field"><label htmlFor={`d${l.key}`}>Closest item on HUD&apos;s checklist</label><select id={`d${l.key}`} value={l.def} onChange={(e) => { const def = e.target.value; set(l.key, { def, ...(def && { severity: usualSeverity(def, rules) ?? "moderate", trade: tradeOf(def) }) }); }}>
              {l.near.length > 0 && <optgroup label="Closest">{l.near.map((m) => <option key={m.def} value={m.def}>{m.item}: {m.text}</option>)}</optgroup>}
              <option value="">None of these. Keep the letter&apos;s words</option>
              <optgroup label="Whole checklist">{deficiencies.filter((d) => !l.near.some((m) => m.def === d.id)).map((d) => <option key={d.id} value={d.id}>{d.item}: {d.text}</option>)}</optgroup>
            </select>{texts.get(l.def) && <small>{texts.get(l.def)!.text}</small>}</p>
            <div className="two">
              <p data-part="field"><label htmlFor={`s${l.key}`}>Time to fix it</label><select id={`s${l.key}`} value={l.severity} onChange={(e) => set(l.key, { severity: e.target.value as Severity })}>{(["life", "severe", "moderate", "low"] as const).map((s) => <option key={s} value={s}>{SEVERITY[s].name}: {SEVERITY[s].short}</option>)}</select></p>
              <p data-part="field"><label htmlFor={`w${l.key}`}>Who fixes it</label><select id={`w${l.key}`} value={l.trade} onChange={(e) => set(l.key, { trade: e.target.value as Trade })}>{Object.entries(TRADES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></p>
            </div>
          </>}
        </li>
      ))}</ul>
      <p><button type="button" className="second" onClick={() => setLines([...lines, { ...read(""), use: true }])}>Add a line</button> <button type="button" className="link" onClick={() => setLines(null)}>Go back to the text</button></p>
    </Form>
  );
}
