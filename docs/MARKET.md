# Who buys Coverplate, and what they might pay

Checked on 2026-12-31. "Opened" means we read the page. "Search only" means we saw a search summary and didn't open the page, because hud.gov refused our automated requests and we stopped there.

## Why now
As of January 2, 2027: housing authorities may keep using the older Housing Quality Standards for vouchers only until **February 1, 2027**. After that they must use HUD's newer NSPIRE standard. Some have already moved: RIHousing says November 2025.
- [HUD Notice PIH 2026-18](https://www.glassborohousing.org/assets/PIH-2026-18.pdf), July 15, 2026, in a copy on a housing authority's site. Opened.
- [90 FR 46911](https://www.govinfo.gov/content/pkg/FR-2025-09-30/html/2025-19070.htm), September 30, 2025. Opened. Both give the same date.
- [RIHousing for landlords](https://www.rihousing.com/wp-content/uploads/2026/05/HCVP-NSPIRE-Inspections-for-Landlords.pdf), May 2026. Opened.
- The date has moved before. Check it on hud.gov on the day a launch message goes out.
- The same HUD notice says HUD is no longer making its own app for voucher inspections.

## Who buys and how many there are
Owners and managers of about 3 to 40 voucher homes who walk homes themselves.

| Fact | Source | How checked |
|---|---|---|
| Voucher landlords fell from about 775,000 in 2009 to 695,000 in 2016. Another HUD report says about 640,000 in 2016 | [Landlord Participation Study](https://www.huduser.gov/portal/sites/default/files/pdf/Landlord-Participation-Study-Final-Report.pdf) | Search only |
| 34.2 landlords for each 100 tenant-based vouchers in 2018, so about 3 voucher homes each on average | Same HUD research | Search only |
| In Baltimore and Cleveland, 42% and 57% of voucher landlords owned fewer than six units | [Urban Landlords and the HCV Program](https://www.huduser.gov/portal/sites/default/files/pdf/Urban-Landlords-HCV-Program.pdf) | Search only |

We found no count of owners with 3 to 40 voucher homes. If one in five of 640,000 landlords fits, that is about 130,000. The one in five is our guess.

## What they use and pay today

| Choice | Price | What it does | Checked |
|---|---|---|---|
| Printed checklist | $0 | Official words, 206 items, no order by room, no deadlines | Opened |
| [UnitTuneUp](https://unittuneup.com/) | $29 plus tax, once for each unit | Room-by-room walk on the device, clean PDF | Opened |
| [NSPIRE landlord kits](https://nspirelandlord.com/) | $47, or $97 for the bundle | Documents and checklists | Opened |
| [PassFirst by BoMoSi](https://bomosi.com/products/passfirst/) | Free walk on iPhone, paid documents. No price shown | Self-check, repairs, photos | Opened |
| [NSPIRE Self-Check](https://nspireselfcheck.com/) | No price shown | For apartment maintenance teams | Opened |
| [Section 8 PreCheck](https://section8precheck.com/) | $29 for each unit | You send a video, it sends a repair list | Search only. The site refused us |
| General landlord software, such as [RentRedi](https://rentredi.com/) and [Landlord Studio](https://landlordstudio.com/) | From about $12 a month, paid yearly | Rent and accounts. No voucher checklist that we saw | Search only |

**Where rivals are strong.** A one-time $29 is an easy yes for one unit. PassFirst is a native app and its walk is free.

**Where we aim to be better.** Several homes in one place. Walks that two people can share. A helper link with after photos. The inspector's letter turned into deadlines. Local rules for four housing authorities. Any phone, not only iPhone.

## Price

![Estimate of buyers and money left at five prices](price-chart.svg)

These are **our estimates**. Nobody has paid yet. Each row is about 100 people who finish a first walk.

| Price a year, ten homes | Stay | Revenue | Cost to serve | Left |
|---|---|---|---|---|
| $49 | 22 | $1,078 | $236 | $842 |
| $79 | 17.5 | $1,383 | $203 | $1,180 |
| **$99** | **15** | **$1,485** | **$183** | **$1,302** |
| $149 | 8.5 | $1,267 | $116 | $1,151 |
| $199 | 5.5 | $1,095 | $83 | $1,012 |

**Why the curve bends where it does.**
- At $49 the price matches the cheapest document kit, so few leave because of money. Most who leave do so because they won't inspect again soon.
- $99 equals about three and a half $29 unit checks. An owner of four or more homes saves from the first round.
- Around $144 a year they can have full landlord software, so $149 is compared with a bigger product. We expect a sharp drop there.
- At $199 mostly managers with many homes stay.

**Supply at each price.** At $49 or less there are printed lists, free walks and one kit. Around $99 there is one document bundle and nothing we found that covers ten homes. At $149 and up sit general landlord tools.

**Cost to serve one customer for a year:** about $9. Photos for ten homes walked twice come to about 60 MB at the size we store. We assumed $2 for hosting and backups and $7 for about 15 minutes of support. Card fees of 2.9% and 30 cents come on top. Check Stripe's current fees.

**Chosen:** $99 a year for ten homes and $249 for forty. Yearly, because inspections are yearly or every second year, and a monthly plan would be cancelled after the first walk. The free trial covers three homes for 30 days, so an owner can finish a real one before paying.

**What would change our mind.** If fewer than 8 of the first 100 pay, test a $29 pass for one home against the yearly plan.

## First 100 customers
Nobody has been contacted. The owner sends these.

1. **Landlord associations** in cities with many vouchers, such as Cleveland, Baltimore and San Diego. Ask to show a walk at a meeting.
2. **Housing authority landlord contacts.** Many run landlord briefings and publish newsletters. They want homes to be ready too. Start with the four whose rules we cover.
3. **Online groups** for voucher landlords and small investors. Answer questions about the new standard first. Follow each group's rules on links.
4. **The free checklist page** at `/checklist`. It answers the searches landlords make when a letter arrives.
5. **Handymen and electricians** who open a helper link. The page carries our name.

**First message, for a landlord association or housing authority contact:**

> Subject: The voucher inspection change on February 1
>
> Hi [name],
>
> From February 1, 2027, every housing authority has to inspect voucher homes with HUD's new standard. A missing smoke alarm or a broken outlet can now mean a fail with 24 hours to fix it.
>
> I made a tool that lets an owner check a home first. They walk room by room with their phone, and end with a repair list and photos. It works without a signal. It can't promise a pass, because the inspector decides.
>
> Could I show it to your members for ten minutes? They can try a sample home at [address] without signing up, and check three of their own homes free. I'd most like to hear what it gets wrong for homes in [city].
>
> [Owner's name]

**First message, for one landlord:**

> Hi [name], I saw you rent to voucher tenants in [city]. The inspection rules change on February 1. Would you walk one of your homes with a tool I made and tell me what it missed? It takes your phone and about as long as a careful walk-through. It's free, and you keep the repair list and photos.

Check the date on hud.gov before sending either one.

## What still needs the owner
- A domain. coverplate.com is parked. A trademark search for the name.
- Hosting with a disk that is backed up, and the public address in `APP_URL`.
- A Stripe account with two yearly prices, and its keys.
- An email service and a contact address.
- A lawyer to read the privacy page, the terms and the wording on not promising a pass.
- One working voucher inspector, or a landlord who was recently inspected, to read the questions.
