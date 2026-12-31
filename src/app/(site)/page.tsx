import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Cutaway } from "@/client/cutaway";
import { House } from "@/client/house";
import { Outlet } from "@/client/outlet";
import { Tag } from "@/client/tag";
import { sources } from "@/engine/data/sources";
import { houseSpots, letterLines } from "@/product/hero";
import { SEVERITY } from "@/product/words";
import walk from "@/shots/walk.png";
import helper from "@/shots/helper.png";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="say">
          <h1>Find it before the inspector does.</h1>
          <p className="lead">Walk your voucher home with your phone, room by room. Leave with a repair list and photos.</p>
          <p><Do path="/api/sample" then="/app" look="main">Try it with a sample home</Do></p>
          <p className="quiet">No account needed. Or <a href="/sign-up">start free with your own homes</a>.</p>
        </div>
        <House spots={houseSpots()}><Cutaway /></House>
      </section>

      <section className="wide-band change">
        <div>
          <p className="leaf"><span>February</span><strong>1</strong><span>2027</span></p>
          <div>
            <h2>The checklist is changing for vouchers</h2>
            <p>HUD&apos;s newer standard, called NSPIRE, replaces the older Housing Quality Standards for voucher homes. Housing authorities may keep using the older one only until February 1, 2027. Some have already moved. Yours can tell you its date.</p>
            <p className="quiet">Sources: <a href={sources.notice!.url}>HUD Notice PIH 2026-18</a>, <a href={sources.startdate!.url}>Federal Register, September 30, 2025</a> and <a href={sources.lifelist!.url}>the list of life-threatening conditions</a>.</p>
          </div>
          <p className="aside">One missing smoke alarm or one broken outlet cover can fail a home, with <strong>24 hours</strong> to fix it.</p>
        </div>
      </section>

      <section className="wide-band below">
        <div>
          <div>
            <h2>It works in the basement</h2>
            <p>No signal? Keep walking. Every answer and photo is saved on your phone first, and goes to your account when you&apos;re back online.</p>
            <p>Tell us what the home has, and you won&apos;t be asked about elevators in a ranch house.</p>
            <p><Link href="/how">See how a walk goes</Link></p>
          </div>
          <div className="phone"><Image src={walk} alt="A phone showing a kitchen question. It is marked as a problem, with a note and a photo." sizes="20rem" /></div>
        </div>
      </section>

      <section className="passed-on">
        <h2>Hand the list to whoever fixes it</h2>
        <p>Pick repairs, type a name and send the link. Your helper sees only those jobs, and needs no account.</p>
        <ol>
          <li><div className="pic"><Outlet /></div><h3>You find it</h3><p>Your photo and note go with the job.</p></li>
          <li><div className="pic phone"><Image src={helper} alt="The page a helper opens: a broken outlet cover with a before photo." sizes="16rem" /></div><h3>They fix it</h3><p>They tick it off and add a photo.</p></li>
          <li><div className="pic"><Outlet whole /></div><h3>You have proof</h3><p>Before and after, ready for the housing authority.</p></li>
        </ol>
      </section>

      <section className="failed">
        <div className="head"><h2>Already failed?</h2><p>Paste the inspector&apos;s letter. Coverplate suggests which checklist item each line means, you confirm it, and it counts down to each deadline.</p></div>
        <div className="letter" role="table" aria-label="An example letter, matched line by line">
          <div role="row" className="top-row"><span role="columnheader">The letter says</span><span role="columnheader">On the checklist</span><span role="columnheader">Your clock</span></div>
          {letterLines.map((l) => <div role="row" key={l.line}><span role="cell" className="typed">{l.line}</span><span role="cell">{l.item}</span><span role="cell"><Tag severity={l.severity} /> {SEVERITY[l.severity].short}</span></div>)}
        </div>
        <p className="quiet">We wrote this letter as an example. The matches come from the product. Miss a deadline, and the housing authority must stop its rent payments until the repair is made: <a href={sources.remedies!.url}>24 CFR 982.404</a>.</p>
      </section>

      <section className="last">
        <div><h2>What it won&apos;t do</h2><ul><li>Tell you a home will pass. The inspector decides, and may see something you missed.</li><li>Replace an electrician, a gas fitter or a lead inspector.</li><li>Score your home or guess its chances.</li></ul></div>
        <div className="price"><p className="sum"><strong>$99</strong> a year for ten homes</p><p>Free for 30 days with up to 3 homes. No card needed.</p><p><Do path="/api/sample" then="/app" look="main">Try it with a sample home</Do></p><p><Link href="/pricing">See pricing</Link></p></div>
      </section>
    </>
  );
}
