# Coverplate

Coverplate helps an owner of voucher homes find problems before the housing inspector does. They walk each home room by room with a phone, with or without a signal, and end with a repair list and a photo report. If the inspector's letter comes, it turns the letter into repairs with deadlines.

It is for people with about 3 to 40 voucher homes who walk homes themselves. It is not a HUD product, and it never promises that a home will pass. The inspector decides.

## Run it

You need Node 24 or newer.

```sh
npm ci
npm run dev        # http://127.0.0.1:5218
```

Choose "Try it with a sample home" on the home page. It needs no account. The database and photos go into `./data`.

Or with Docker:

```sh
docker compose up --build
```

| Command | What it does |
|---|---|
| `npm test` | Engine, letter and API tests |
| `PW_CHANNEL=chrome npm run test:e2e` | Builds, then walks the full journey in Chrome at laptop and phone sizes |
| `npm run typecheck` | Types |
| `npm run seed` | Makes a sample workspace with its own sign-in |
| `npm run outbox` | Shows emails that were not sent because no mail server is set |
| `npm run backup` | Copies the database and photos to a new folder |

`GET /api/health` answers when the database can be used. Migrations run when the server starts.

## Settings

Copy `.env.example` to `.env`. Everything is optional on your own computer. In production you need `APP_URL` with https, `AUTH_SECRET`, `SMTP_URL`, `MAIL_FROM` and `CONTACT_EMAIL`. Payments switch on only when all four Stripe settings are there. Without them people get the free trial and nothing pretends to take money.

The phone walk needs https to work with no signal, because browsers only allow offline pages there. `127.0.0.1` is the exception.

## Backup and restore

`npm run backup` is safe while the app runs. To restore, stop the app, move the current `DATA_DIR` aside, put the backup folder in its place, and start the app. Keep `AUTH_SECRET` the same, or everyone has to sign in again.

## How it works

- `src/engine/` holds the rules and has no framework code. `data/deficiencies.ts` has 206 items with a severity for each place. `data/checks.ts` has our questions and links each fault to an item. `data/local.ts` has the differences for four housing authorities. `change.ts` has every sentence that changes on February 1, 2027, both ways. `data/sources.ts` has each official document with its link and date.
- `src/product/` stores homes, walks, repairs and letters, and makes the PDF.
- `src/client/offline.ts` keeps homes, answers and photos on the phone and sends them when there is a signal. `public/sw.js` keeps the walk page itself.
- `src/server/` is the shared account and workspace code.

When two phones answer the same question, the later answer wins and the earlier one goes to the history.

## Measured against the simple way

The simple way is HUD's printed form: 206 items in the order of the form. Coverplate asks only what fits the home, in the order you walk it.

| Home | Questions in Coverplate |
|---|---|
| 1-bedroom apartment | 160 |
| 2-bedroom apartment | 176 |
| 3-bedroom house, one floor, all electric | 168 |
| 3-bedroom house from 1954, two floors and a basement, gas, a child under 6, no dryer and no fence | 202 |

These come from `questionCount` in `src/product/hero.ts`, which also fills in the How it works page.

One question can cover several items, and the same question comes up in each room, so these numbers can't be compared one to one with 206. We have not timed a walk against paper.

For letters, the simple way is to count the words a line shares with each item on the form.

| Letter lines | Right first, Coverplate | Right first, shared words | In the first five, Coverplate | In the first five, shared words |
|---|---|---|---|---|
| Held-back test, 31 lines from Rhode Island | 27 | 15 | 30 | 18 |
| Used while building, 57 lines from San Diego | 48 | 29 | 56 | 38 |

Read these with care:
- We labelled the lines by hand before we wrote the matcher, but had read both documents when we chose its synonyms.
- We scored the held-back lines more than once.
- Some of the held-back Rhode Island lines nearly repeat HUD's own words, which helps both methods.
- One held-back line is about cracked or broken outlet and switch covers. We labelled it "Outlet or switch is damaged" before we read HUD's detailed wording, which puts a cover under "Exposed electrical conductor". We left the label. Counted the other way, 26 are right first.
- The lines come from landlord guides, not from real letters.

So a person confirms every line before it becomes a repair. Run it again with `node tests/eval/letters.ts` (add `test` for the held-back lines).

## Limits

- The checklist comes from a state's copy of HUD's form dated September 2024, checked against the April 2026 Federal Register. HUD has a newer form dated May 2026 that we couldn't open.
- HUD's detailed wording, with sizes and examples, was open to us only for the items from Address to GFCI, in an inspectors' workbook from July 2026. We compared those answers with it in January 2027 and reworded 14 of them. The rest follow the one-line text on HUD's form.
- Local rules cover San Bernardino County, Sonoma County, Rhode Island and San Diego. Elsewhere it uses HUD's rules and tells you to ask your housing authority.
- Questions follow HUD's newer standard, NSPIRE, for every home. Until February 1, 2027 a housing authority may still inspect by the older one. The page of each home says so and tells the owner to ask. The app has no questions for the older standard.
- An open slot or wire can need an electrician, and a plain cover plate usually doesn't. The app names an electrician for both, and the repair text says which part is which. You can change who does it.
- It covers vouchers, not public housing or multifamily scoring.
- It doesn't judge photos.
- "Repaired" in a report means that the owner or a helper marked it. The report says that nobody from the housing authority checked it.
- No inspector has reviewed the questions yet.

See `docs/PRODUCT.md`, `docs/MARKET.md`, `STATUS.md`, `DATA_LICENSES.md` and `brand/BRAND.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
