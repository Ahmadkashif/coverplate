import type { Metadata } from "next";
import Link from "next/link";
import { PAYMENTS } from "@/product/words";
export const metadata: Metadata = { title: "Help", description: "Answers about walking with no signal, photos, helpers, deadlines and your data." };
const all: [string, [string, string][]][] = [
  ["Walking a home", [
    ["How do I get my phone ready?", "Sign in on the phone, open Walk this home once with a signal, and wait for the line that says the phone is ready. You can add the page to your home screen from your browser's menu."],
    ["What if the signal drops halfway?", "Keep going. The top of the page says whether your work is saved only on the phone or also in your account. Open the page again when you have a signal, and it sends the rest."],
    ["Can I clear my browser?", "Not before your work is in your account. Clearing the browser's data deletes anything saved only on the phone."],
    ["Can two people walk one home?", "Yes. Start the walk on one phone and let it save, then open it on the other. If you both answer the same question, the later answer is kept and the earlier one stays in History."],
    ["What does \"The other 12 are fine\" do?", "It marks every question you haven't answered in that room as fine. A question you marked as a problem stays open until you say what is wrong. Only use it when you have looked."],
  ]],
  ["Repairs and deadlines", [
    ["Why do some repairs have no deadline?", "Only an inspector's notice starts a clock. Repairs you found yourself have none, so you can fix them first."],
    ["The letter gives another date.", "Follow the letter. You can enter a later date your housing authority agreed to."],
    ["What happens if a repair is late?", `${PAYMENTS} If the tenant caused the damage, ask the housing authority who has to fix it.`],
    ["Is a cracked outlet cover a fail?", "We read HUD's words as an inspector's workbook prints them: a missing cover, a gap wider than half an inch or a wire that shows is life-threatening. A hairline crack alone isn't named there, and inspectors differ. Changing the cover settles it."],
    ["Who fits a new outlet cover?", "The repair list names an electrician, because a wire may be bare or loose behind it. If the only fault is the plastic plate, many owners or handymen change it with the circuit off. You can change who does a repair on the Repairs page."],
    ["Why does an old report use other words?", "We made some answers more exact in January 2027. A finished walk keeps the words and the severity it had. An unfinished one asks you to pick again."],
    ["Can my helper see my other homes?", "No. The link shows only the repairs you picked, with the address of each home. It never shows prices. You can switch it off on the Repairs page."],
    ["I sent a link to the wrong person.", "On the Repairs page, choose Replace with a new link. The old one stops working at once."],
  ]],
  ["Photos and reports", [
    ["Do photos show where I was?", "The app redraws each photo on your phone before sending it, which leaves out the location your phone stored."],
    ["Why can't I remove this photo?", "Photos of a repair marked as done stay with it as proof, even when you delete the walk. An owner can remove one for good, for example for privacy: open Done on the Repairs page and choose Remove under the photo. History shows who removed it."],
    ["Why can't I delete this repair?", "It was marked as done once, so it and its photos from then are proof. Anyone in the workspace can open it again, but only an owner can delete it. The same goes for a letter or a home with such a repair, but anyone can put a home away. If you change the walk to fine, the repair stays and says so."],
    ["Some letters show as question marks in the PDF.", "The PDF can only write letters used in Western European languages. The page itself shows everything, so print that instead."],
  ]],
  ["Your account", [
    ["How do I get my data out?", "An owner can download everything from Workspace, including photos."],
    ["How do I delete my account?", "Open Account and choose Delete my account. If you're the only person in a workspace, it is deleted too."],
  ]],
];
const slug = (t: string) => t.toLowerCase().replaceAll(" ", "-");
export default function Page() {
  return <><div className="intro"><h1>Help</h1><p className="lead">Short answers about walks, repairs, reports and your account.</p></div><div className="helped"><nav aria-label="Topics"><ul>{all.map(([t]) => <li key={t}><a href={`#${slug(t)}`}>{t}</a></li>)}</ul><p>Still stuck? <Link href="/contact">Write to us</Link>.</p></nav><div>{all.map(([t, qs]) => <section key={t} id={slug(t)}><h2>{t}</h2><div>{qs.map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}</div></section>)}</div></div></>;
}
