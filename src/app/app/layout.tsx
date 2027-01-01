import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Brand } from "@/client/icons";
import { Nav } from "@/client/nav";
import { KeepReady, SignOut } from "@/client/ready";
import { niceDate } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { robots: "noindex" };
export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="top">
        <a href="/app" aria-label="Coverplate, your homes"><Brand /></a>
        <Nav account={!ws.sample} />
        <div className="end"><span className="quiet">{ws.name}</span>{!ws.sample && <SignOut />}</div>
      </header>
      <main id="main" className="page">
        {state === "sample" && <p role="note" className="strip">This is made-up sample data, and it&apos;s deleted after 24 hours. <a href="/sign-up">Create an account for your own homes</a></p>}
        {state === "trial" && billing && <p role="note" className="strip">Free trial until {niceDate(dayOf(ws, trialEndsAt))}. <a href="/app/settings#plan">See plans</a></p>}
        {state === "ended" && <p role="note" className="strip">Your free trial has ended. You can still read and export everything. <a href="/app/settings#plan">Choose a plan to make changes</a></p>}
        <KeepReady />
        {children}
      </main>
    </>
  );
}
