// DRAFT: a lawyer must review this page before launch. Tracked in STATUS.md.
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", description: "The agreement for using Coverplate, in plain words." };
export default function Page() {
  return <div className="ruled"><h1>Terms</h1><p>By using Coverplate you agree to these terms.</p>
    <h2>What it is</h2><p>Coverplate helps you check your own homes and keep track of repairs. It is not an inspection, legal advice or a promise that a home will pass. The housing authority decides, and its letters and rules come first.</p>
    <h2>Safety</h2><p>Don&apos;t touch bare wires, open a live electrical panel or try to fix a gas leak. If you smell gas, leave and call the gas company from outside. Use licensed people where the law asks for them.</p>
    <h2>Your homes and your data</h2><p>Only add homes you own or manage, and photos you&apos;re allowed to take. Your data stays yours. You let us store it and show it to the people you choose.</p>
    <h2>Paying</h2><p>Plans are paid a year ahead and renew each year until you cancel. You can cancel at any time and keep using the plan until the year ends. We tell you before a price changes.</p>
    <h2>Ending</h2><p>You can delete your account at any time. We may close an account that breaks the law or harms others, and will give you time to take your data out where we can.</p>
    <h2>Limits</h2><p>We work to keep the rules correct and the service running, but can&apos;t promise it will never be wrong or unavailable. Where the law allows, our responsibility is limited to what you paid us in the past year.</p></div>;
}
