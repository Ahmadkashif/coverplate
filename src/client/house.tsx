"use client";
import { type ReactNode, useState } from "react";
import type { Spot } from "@/product/hero";
import { SEVERITY } from "@/product/words";
import { Tag } from "./tag";

/** Where each strip of tape hangs, in percent of the drawing. */
const AT: Record<string, [number, number]> = { "smoke-place": [43.3, 35.5], window: [21.3, 48], outlets: [31.5, 69], handrail: [82, 68], "water-heater": [49, 90] };
/** A house to tap. Each strip of tape opens the question the product asks there, with its real answer. */
export function House({ spots, children }: { spots: Spot[]; children: ReactNode }) {
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<Record<string, "ok" | "bad">>({});
  const s = spots[at]!, mine = said[s.id], fault = mine === "bad" ? s.fault : null;
  const found = Object.values(said).filter((x) => x === "bad").length;
  const say = (v: "ok" | "bad") => setSaid({ ...said, [s.id]: v });
  return (
    <>
      <div className="house">
        {children}
        {spots.map((x, i) => <button key={x.id} type="button" className={`spot ${said[x.id] === "bad" ? "bad" : ""}`} style={{ left: `${AT[x.id]![0]}%`, top: `${AT[x.id]![1]}%` }} aria-pressed={i === at} aria-controls="ask" onClick={() => { setAt(i); document.getElementById("ask")!.scrollIntoView({ block: "nearest" }); }}><span>{x.name}</span></button>)}
      </div>
      <div className="ask" id="ask">
        <p className="quiet">{s.room}. Tap the tape in the house to change the question.</p>
        <h2 id="hq">{s.ask}</h2>
        <details key={s.id}><summary>How to check</summary><p>{s.how}</p></details>
        <div className="choices" role="group" aria-labelledby="hq"><button type="button" className="choice ok" aria-pressed={mine === "ok"} onClick={() => say("ok")}>Fine</button><button type="button" className="choice problem" aria-pressed={fault !== null} onClick={() => say("bad")}>Problem</button></div>
        <div aria-live="polite">
          {mine === "ok" && <p className="written">{s.look}</p>}
          {fault && <>
            <div className="written new" key={s.id}><p><strong>Added to your repair list:</strong> {fault.say.charAt(0).toLowerCase() + fault.say.slice(1)}.</p><p><Tag severity={fault.severity} /> {SEVERITY[fault.severity].clock}.</p><p><strong>{fault.who}:</strong> {fault.fix}</p></div>
            {found === spots.length && <p><strong>You found all {spots.length}.</strong> A real walk asks about every room.</p>}
          </>}
        </div>
      </div>
    </>
  );
}
