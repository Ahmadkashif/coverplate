import type { Metadata } from "next";
import { ContactForm } from "@/client/contact-form";
export const metadata: Metadata = { title: "Contact", description: "Write to Coverplate about your account, a rule that looks wrong, or your housing authority's own rules." };
export default function Page() {
  return <><div className="intro"><h1>Write to us</h1><p className="lead">About your account, a rule that looks wrong, or your housing authority&apos;s own checklist.</p></div><div className="contact"><ContactForm /><div><h2>Tell us when a rule looks wrong</h2><p>Name the item, your housing authority and the page that says otherwise. We check it against the official document and correct the checklist.</p><h2>What we can&apos;t answer</h2><p>We can&apos;t say whether your home will pass or argue with an inspector for you. Your housing authority&apos;s inspection office can explain a result, and tell you how to ask for more time.</p></div></div></>;
}
