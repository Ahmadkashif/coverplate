# Coverplate: what it is and how we know it works

Folder name: `p18-nspireready`. Port 5218, tests 5318.

**Buyer.** Someone who owns or manages about 3 to 40 homes rented with housing vouchers, walks the homes themselves, and hands repairs to one or two people.

**Their job today.** The housing authority sends a date. They print HUD's checklist, or remember the last inspection, walk through, write notes on paper, text photos to a handyman, and hope. If the home fails, a letter comes with clocks on it: 24 hours for some items, usually 30 days for the rest. If a repair is theirs to make and they miss the deadline, the rent payments stop until it's fixed, and that money doesn't come back.

**Promise.** Find what is likely to fail before the inspector comes, and leave with a repair list and a photo report. We never promise that a home will pass.

**The one group we serve better.** Rivals sell a check for one unit, once. We serve the owner of several homes across the whole loop: walk, repairs, helper, proof, letter, deadline, next walk.

## The full journey
1. Try a filled sample from the home page with no account, or sign up.
2. Add a home. A few facts about it decide which questions come up.
3. Walk it with a phone, with or without a signal. Tap Fine, Problem, Not here or Can't check. Add notes and photos.
4. Finish. See what is likely to fail, what couldn't be checked and what was skipped.
5. Work from the repair list, by trade. Add prices. Hand some repairs to a helper by link.
6. The helper ticks jobs off and adds after photos, with no account.
7. Print or download the photo report.
8. If a letter comes, paste it, confirm each line, and follow the countdown.
9. Walk again later. Repairs that are fine now close themselves. Everything is in the history and the export.

## Acceptance criteria
1. A stranger can open a filled sample from the home page in one click, clearly marked as sample.
2. Every item on the voucher checklist can be reached by some question, and every question fits the home described.
3. A walk can be started, answered, photographed and finished with no signal, survives closing the page, and arrives in the account when the signal returns, with nothing lost or doubled.
4. Two people can answer one walk. The later answer wins and the earlier one is kept in the history.
5. A finished walk gives repairs by trade, with severity, places, notes and photos. The report shows HUD's wording, what couldn't be checked and what wasn't answered.
6. The report downloads as a PDF with the photos in it. It counts open and repaired findings separately. A repaired one shows the day, who marked it, and its photos from before and after, or says that there is none.
7. A helper opens a link without an account and sees only the repairs they were given. The link can be replaced and switched off.
8. A pasted letter gives suggested checklist items that a person confirms, and correct deadlines in the home's own time zone, also when the clocks change.
9. On held-back letter lines, our suggestions beat plain word matching.
10. No workspace can read or change another's data, photos or links.
11. Plan limits hold, and without Stripe keys nothing pretends to take money.
12. Every page passes automated WCAG 2.1 AA checks and fits a screen 360 pixels wide.

## Not in version one
- Guessing problems from photos. It would need checked pictures of real inspections, which we don't have.
- A chance of passing. We have no inspection results.
- Local rules beyond four housing authorities.
- Sending proof to the housing authority for the owner.
- Public housing and multifamily scoring, which use other rules.
- Spanish. It should come next, because many helpers would use it.
