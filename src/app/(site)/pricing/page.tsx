import type { Metadata } from "next";
import { product } from "@config";
export const metadata: Metadata = { title: "Pricing", description: "Free for 30 days with up to 3 homes. Then $99 a year for ten homes or $249 a year for forty." };
const space = (mb: number) => (mb >= 1000 ? `${mb / 1000} GB` : `${mb} MB`);
/** One small house for each home the plan covers. */
const Street = ({ n }: { n: number }) => <div className="street" aria-hidden="true">{Array.from({ length: n }, (_, i) => <svg key={i} viewBox="0 0 24 24"><path d="M2 12 12 3l10 9h-3v10H5V12z" /><path d="M10 15h4v7h-4z" className="gap" /></svg>)}</div>;
export default function Page() {
  const all = [{ name: "Free trial", price: "$0", per: `for ${product.trialDays} days`, l: product.trial.limits }, ...product.plans.map((p) => ({ name: p.name, price: `$${p.yearly}`, per: "a year", l: p.limits }))];
  return (
    <>
      <div className="intro"><h1>One price a year, however often you walk</h1><p className="lead">Every plan includes everything: walks with no signal, photo reports, repair lists, helper links and letter deadlines.</p></div>
      <ul className="rates">{all.map((p) => <li key={p.name}><h2>{p.name}</h2><p className="sum"><strong>{p.price}</strong> {p.per}</p><Street n={p.l.homes} /><p>Up to {p.l.homes} homes, {p.l.members} people and {space(p.l.storageMb)} of photos</p></li>)}</ul>
      <p><a className="button" href="/sign-up">Start free</a> <span className="quiet beside">No card needed.</span></p>
      <section className="asked"><h2>Questions about paying</h2><div>
        <div><h3>What happens when the trial ends?</h3><p>You can still read, print and export everything. To add or change things, choose a plan.</p></div>
        <div><h3>Do helpers count as people?</h3><p>No. Someone who opens a repair link doesn&apos;t need an account and doesn&apos;t count.</p></div>
        <div><h3>What if I sell a home?</h3><p>Put it away. It stops counting, and its reports stay.</p></div>
        <div><h3>I have more than forty homes.</h3><p>Coverplate is made for owners who walk their own homes. A large company will be better served by software for inspection teams.</p></div>
      </div></section>
    </>
  );
}
