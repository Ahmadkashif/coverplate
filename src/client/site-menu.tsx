"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
const all = [["/how", "How it works"], ["/pricing", "Pricing"], ["/checklist", "Checklist"], ["/help", "Help"]] as const;
/** One row of links, or a Menu button on a phone. */
export function SiteMenu() {
  const at = usePathname(), box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (box.current) box.current.open = false; }, [at]);
  useEffect(() => {
    const shut = (e: Event) => { const d = box.current; if (!d?.open) return; if (e instanceof KeyboardEvent) { if (e.key === "Escape") { d.open = false; d.querySelector("summary")!.focus(); } } else if (!d.contains(e.target as Node)) d.open = false; };
    document.addEventListener("keydown", shut); document.addEventListener("pointerdown", shut);
    return () => { document.removeEventListener("keydown", shut); document.removeEventListener("pointerdown", shut); };
  }, []);
  const links = all.map(([to, name]) => <Link key={to} href={to} aria-current={at === to ? "page" : undefined}>{name}</Link>);
  return <nav aria-label="Main"><span className="wide">{links}</span><a href="/sign-in">Sign in</a><details ref={box} className="menu"><summary>Menu</summary><div>{links}</div></details></nav>;
}
