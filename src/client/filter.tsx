"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
/** Hides table rows that don't have the words. Without JavaScript the whole table shows. */
export function Filter({ children }: { children: ReactNode }) {
  const [text, setText] = useState(""), [shown, setShown] = useState<number | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => { let n = 0; const w = text.toLowerCase().split(/\s+/).filter(Boolean); for (const r of box.current!.querySelectorAll<HTMLElement>("tbody tr")) { const t = r.textContent!.toLowerCase(), on = w.every((x) => t.includes(x)); r.hidden = !on; if (on) n++; } setShown(n); }, [text]);
  return <><p data-part="field"><label htmlFor="find">Find an item</label><input id="find" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="smoke, window, toilet" /></p><p role="status">{shown !== null && `${shown} ${shown === 1 ? "item" : "items"}`}</p><div ref={box} className="scroll" role="region" aria-label="Checklist items" tabIndex={0}>{children}</div></>;
}
