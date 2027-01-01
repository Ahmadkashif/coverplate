// DRAFT: a lawyer must review this page before launch. Tracked in STATUS.md.
import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacy", description: "What Coverplate keeps, why, who can see it and how to delete it." };
export default function Page() {
  return <div className="ruled"><h1>Privacy</h1><p>We keep what you need to check and repair your homes. We don&apos;t sell it, show ads or use trackers.</p>
    <h2>What we keep</h2><ul><li>Your name, email address and a scrambled form of your password</li><li>Your homes, walks, notes, photos, letters and repairs</li><li>A history of who changed what</li><li>Your workspace&apos;s time zone, which your browser tells us</li><li>Your device&apos;s network address and browser type for each sign-in, to protect your account</li><li>Messages you send from our contact page, so we can answer them</li></ul>
    <h2>What stays on your phone</h2><p>To work with no signal, the walk keeps your list of homes, unfinished walks and photos in your browser. Signing out removes them.</p>
    <h2>Who can see it</h2><p>The people in your workspace can. A helper with a link sees only the repairs you picked, with their photos and addresses. If you pay, Stripe handles your card, and we never see its number. The company that hosts our servers and the one that sends our email handle data for us.</p>
    <h2>Tenants</h2><p>Photos of an occupied home can show a tenant&apos;s belongings. Take only what shows the repair, and follow your lease and state law about entering. You can ask whether a child under 6 lives in a home, because lead rules depend on it. We keep only yes or no.</p>
    <h2>Taking it out or deleting it</h2><p>Download your data from Workspace at any time. Deleting a home, workspace or account deletes its data and photos from our live system straight away. Backups are overwritten later. Sample homes are deleted after 24 hours.</p>
    <h2>Cookies</h2><p>We only use cookies that keep you signed in. They aren&apos;t used for anything else.</p>
    <p>Questions? <Link href="/contact">Contact us</Link>.</p></div>;
}
