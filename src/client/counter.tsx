"use client";
import { useState } from "react";
/** How many questions a home gets, worked out by the same plan the walk uses. */
export function Counter({ homes }: { homes: { name: string; count: number }[] }) {
  const [at, setAt] = useState(0);
  return <div className="counter"><fieldset><legend>Pick a home</legend>{homes.map((h, i) => <label key={h.name} className="tick"><input type="radio" name="home" checked={i === at} onChange={() => setAt(i)} /> <span>{h.name}</span></label>)}</fieldset><p aria-live="polite"><strong>{homes[at]!.count}</strong> questions, in the order you walk</p></div>;
}
