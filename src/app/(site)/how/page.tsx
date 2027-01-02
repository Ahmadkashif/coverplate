import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Counter } from "@/client/counter";
import { Tag } from "@/client/tag";
import { houseSpots, questionCount } from "@/product/hero";
import { groupBy } from "@/product/words";
import helper from "@/shots/helper.png";
import report from "@/shots/report.png";
import walk from "@/shots/walk.png";
export const metadata: Metadata = { title: "How it works", description: "From adding a home to a repair list, a photo report and proof of each repair, in five steps." };
const homes = [
  { name: "1-bedroom apartment", count: questionCount({ building: "multi", bedrooms: 1 }) },
  { name: "3-bedroom house, one floor, all electric", count: questionCount({ bedrooms: 3 }) },
  { name: "3-bedroom house from 1954, two floors and a basement, gas, a child under 6, no dryer and no fence", count: questionCount({ bedrooms: 3, levels: 2, basement: true, fuelBurning: true, waterHeater: "gas", yearBuilt: 1954, childUnder6: true }) },
];
export default function Page() {
  const jobs = groupBy(houseSpots(), (s) => s.fault.who);
  return (
    <>
      <div className="intro"><h1>One walk, from the front door to the basement</h1><p className="lead">Five steps. Most of it happens on your phone, in the home.</p></div>
      <ol className="path">
        <li><div><h2>Say what the home is like</h2><p>Bedrooms, floors, year built, what burns gas. It takes a few minutes and decides which questions you get.</p></div><Counter homes={homes} /></li>
        <li><div><h2>Walk it with your phone</h2><p>Open the walk once with a signal, and it works without one from then on. Tap Fine, Problem, Not here or Can&apos;t check. When you&apos;ve looked at everything else in a room, mark the rest as fine in two taps.</p><p>For a problem, pick what&apos;s wrong, add a note and take photos. Two people can walk different floors, and their answers are joined.</p></div><div className="phone"><Image src={walk} alt="A kitchen question marked as a problem, with a note and a photo." sizes="20rem" /></div></li>
        <li><div><h2>Get the repair list</h2><p>Repairs are sorted by who usually does them, the most serious first. The same repair in three rooms is one job with three places. Add your own prices, and it totals them.</p></div><div className="slip">{[...jobs].map(([who, list]) => <section key={who}><h3>{who}</h3><ul>{list.map((s) => <li key={s.id}><Tag severity={s.fault.severity} /> {s.fault.fix} <span className="quiet">{s.room}</span></li>)}</ul></section>)}</div></li>
        <li><div><h2>Hand it over</h2><p>Send a link to a handyman or an electrician. They see only their jobs, tick them off and add after photos.</p></div><div className="phone short"><Image src={helper} alt="The page a helper opens, with their two repairs." sizes="20rem" /></div></li>
        <li><div><h2>Keep the photo report</h2><p>Print it or download the PDF. It holds each problem with HUD&apos;s own wording, and says if it&apos;s open or marked as repaired. A repair shows its photos from before and after, side by side. It also lists what you couldn&apos;t check, so nothing is hidden.</p></div><div className="paper"><Image src={report} alt="A photo report showing a window lock marked as repaired, with the day, who marked it, and a drawing from before." sizes="24rem" /></div></li>
      </ol>
      <section className="last">
        <div><h2>If the home already failed</h2><p>Paste the letter, confirm what each line means and enter when you were told. You get a countdown for each repair. If your letter gives a different date, follow the letter.</p><p><Link href="/method">Where the rules come from</Link></p></div>
        <div className="price"><p className="sum">See a finished walk</p><p>The sample has three homes, a report, a letter and repairs with a helper.</p><p><Do path="/api/sample" then="/app" look="main">Try it with a sample home</Do></p></div>
      </section>
    </>
  );
}
