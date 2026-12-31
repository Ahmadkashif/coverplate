import type { ReactNode } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { product } from "@config";
import { Brand } from "@/client/icons";
import { SiteMenu } from "@/client/site-menu";

// Made on request, because the public address is only known when the server runs.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? `http://127.0.0.1:${product.port}`),
  openGraph: { siteName: product.name, type: "website", images: [{ url: "/share.png", width: 1200, height: 630, alt: "Find it before the inspector does. Coverplate." }] },
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="site-top"><Link href="/" aria-label="Coverplate home"><Brand /></Link><SiteMenu /></header>
      <main id="main" className="site">{children}</main>
      <footer className="site-end"><div><nav aria-label="More"><Link href="/method">Where the rules come from</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav><p className="quiet">Coverplate is a private product. It isn&apos;t part of HUD or any housing authority, and it doesn&apos;t inspect homes. The housing authority&apos;s inspector decides whether a home passes.</p></div></footer>
    </>
  );
}
