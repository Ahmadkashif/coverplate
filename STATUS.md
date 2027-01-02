# Status of Coverplate, 2027-01-02

164 unit and API tests and 22 browser tests pass. The browser tests walk the full journey at laptop and phone size (360 pixels) on a production build. The last run from a clean copy was on 2027-01-01, before the newest changes. Before the last website changes, a backup was restored and the Docker image was built, started and asked for a sample.

| # | Criterion | State | Proof |
|---|---|---|---|
| 1 | Sample in one click, marked | passed | `journey.spec.ts`, "the sample opens in one click" |
| 2 | Every checklist item can be reached, and questions fit the home | passed | `engine.test.ts`. `change.test.ts`, "a cover stands under exposed wiring" |
| 3 | Walk with no signal, nothing lost or doubled | passed | `journey.spec.ts`, "walk a home with no signal". API side: `homes.test.ts` |
| 4 | Two people on one walk | passed | `homes.test.ts`, "two phones on one walk". `journey.spec.ts`, "a second phone carries on" |
| 5 | Repairs by trade and a full report that counts open and repaired findings apart | passed | `homes.test.ts`, `engine.test.ts`, `report.test.ts` |
| 6 | PDF with photos, and each repair from before and after | passed | `report.test.ts` reads the words and pictures inside the PDF. `journey.spec.ts`, "a repair marked as done" |
| 7 | Helper link, limited to its repairs. It doesn't name us or mention vouchers | passed | `share.test.ts`. `journey.spec.ts`, "walk a home with no signal" |
| 7b | A repair that was marked as done once, its photos from then, and its letter and home need an owner to delete them | passed | `finished.test.ts`. `journey.spec.ts`, "a member can open finished work again" |
| 8 | Letter to deadlines in the home's time zone | passed | `clock.test.ts`, `engine.test.ts`, `homes.test.ts` |
| 8b | Each home keeps its own time zone. Everything else goes by the workspace's | passed | `today.test.ts`, `zone.test.ts`. `journey.spec.ts`, "accounts" |
| 9 | Beats plain word matching on held-back lines | passed | 27 of 31 first against 15. See the README for the caveats |
| 10 | Workspaces are kept apart | passed | `isolation.test.ts`, every address with an id and every method |
| 11 | Plan limits, no pretend payments | passed | `plans.test.ts` |
| 12 | WCAG 2.1 AA checks, 360 pixels | passed | axe on every page in `journey.spec.ts` |

## What the owner needs to do, most important first
1. **Compare HUD's May 2026 voucher form with our checklist, before selling anything.** Our questions come from a state's copy of the 2024 form, checked against the April 2026 Federal Register. hud.gov refused our automated requests, so nobody here has opened the May 2026 form. The rule changes on February 1, 2027, and selling an older checklist that week is the biggest risk in this product. Open the form in a browser, go through `src/engine/data/checks.ts` and `deficiencies.ts` beside it, and correct any difference.
2. Have a lawyer review the privacy and terms pages.
3. Ask one working voucher inspector to read the questions.
4. Set `CONTACT_EMAIL` and the mail server. Until then, contact messages wait in the outbox (`npm run outbox`).
5. Add the Stripe keys, choose hosting and run a trademark search on the name.

## Website
Lighthouse on the production build, on this computer, for home, pricing, checklist and sign-up. At laptop settings: performance 99 to 100. Accessibility is 100 at both sizes. At phone settings the performance scores aren't settled: the computer was overloaded (load about 26 on 16 cores), and four runs of the same page ranged from 71 to 97 on home, 75 to 97 on pricing, 76 to 87 on checklist and 74 to 95 on sign-up. Before the website changes, on a quieter computer, they were 99 to 100. Run them again when the computer is quiet. The home page is 273 to 286 KB before pictures. `npm audit` found no known problems before these changes, which added no packages.

## Kit files changed
- `tests/api/isolation.test.ts`: it used the kit's example notes. It now uses homes. Nothing else changed in it.
- `next.config.ts`: `agentRules: false`, so Next doesn't write an extra file into the folder.
- `.env.example`, `compose.yaml`: `CONTACT_EMAIL` and the plan names.
- `src/server/scoped.ts`: `list` can keep rows with the same value in the order they were added.

## Changed on 2027-01-02
- A broken or missing outlet cover now stands under "Exposed electrical conductor". It stood under "Outlet or switch is damaged". Both are life-threatening with 24 hours, so no tag or deadline changed.
- 14 answers from Address to GFCI were reworded after the detailed wording in an inspectors' workbook. A finished walk keeps its old words. An unfinished one asks the person to pick again (`change.test.ts` and `journey.spec.ts`, "an answer we have reworded").
- "The other 12 are fine" leaves out a question that was marked as a problem and waits for the exact answer (`journey.spec.ts`, "an answer we have reworded").
- If an old repair and a new walk describe the same cover, both repairs stay open until one is marked as done or deleted.
- The sentence about stopped payments now says that it applies when the repair is the owner's to make, and that the money isn't paid back.
- Every sentence that goes out of date on February 1, 2027 changes by itself that day. Each home says which standard its questions follow.
- Sample: inspections fall on working days, and the notes and drawings of the outlet, the alarm and the paint agree with their findings.

## Fixed on 2027-01-01
With several walks of one home on one day, a repair could go back to the note, rooms and photos of an older walk when a walk was deleted. The walk added last now counts as the newest, also in the lists (`homes.test.ts`, "of several walks on one day").

## Known limits
- The rules come from a state's copy of HUD's 2024 form, checked against the April 2026 Federal Register. hud.gov refused our automated requests, so we stopped there. The owner should compare HUD's May 2026 form by hand.
- The February 1, 2027 date is from the Federal Register and a copy of HUD's notice, not from hud.gov itself.
- HUD's detailed wording was open to us only for the items from Address to GFCI. The other answers follow the one-line text of the form.
- No inspector has reviewed the questions.
- The day under an after photo is the day it was added. The app can't know when it was taken.
- A helper's link leaves out our own words about the housing authority. Text that the owner types, or copies from the inspection letter, is shown as it is.
- Deleting a walk keeps every repair that was marked as done once, with its photos. They go when an owner deletes the repair or removes one, or deletes the home. An older backup still has them.
- For a repair that was done and opened again before this rule was added, the history shows it by its title. If two repairs have the same title we can't tell, so neither is protected.
- Privacy and terms are drafts. **A lawyer must review both before launch.**
- The name had a web search, not a trademark search.
- Stripe and email were tested with stand-ins, not real accounts.
