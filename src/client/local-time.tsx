"use client";
import { useEffect, useState } from "react";
const show = (at: string, zone?: string) => new Date(at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zone });
/** A time on the reader's own clock. The server can't know that clock, so UTC shows until the page is live. */
export function LocalTime({ at }: { at: string }) {
  const [text, setText] = useState(`${show(at, "UTC")} UTC`);
  useEffect(() => setText(show(at)), [at]);
  return <time dateTime={at}>{text}</time>;
}
