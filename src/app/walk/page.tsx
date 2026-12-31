import type { Metadata } from "next";
import { WalkApp } from "@/client/walk";

// The same page for everyone, with nobody's data in it, so a phone can keep it.
export const metadata: Metadata = { title: "Walk a home", robots: "noindex" };
export const dynamic = "force-static";
export default function Page() { return <WalkApp />; }
