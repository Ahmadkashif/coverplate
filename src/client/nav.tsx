"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function Nav({ account }: { account: boolean }) {
  const at = usePathname();
  const all = [["/app", "Homes"], ["/app/repairs", "Repairs"], ["/app/history", "History"], ["/app/settings", "Workspace"], ...(account ? [["/app/account", "Account"]] : [])] as [string, string][];
  return <nav aria-label="Main">{all.map(([to, name]) => <Link key={to} href={to} aria-current={(to === "/app" ? at === to || at.startsWith("/app/homes") || at.startsWith("/app/walks") : at.startsWith(to)) ? "page" : undefined}>{name}</Link>)}</nav>;
}
