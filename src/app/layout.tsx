import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${product.name}: check a voucher home before the inspector does`, template: `%s | ${product.name}` },
  description: "Walk a housing voucher home room by room with your phone, find what is likely to fail the new inspection, and leave with a repair list and a photo report.",
  appleWebApp: { title: product.name, capable: true },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icon-180.png" },
};
export const viewport: Viewport = { themeColor: "#e3e8e0" };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
