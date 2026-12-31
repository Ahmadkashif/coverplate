# Where the data and fonts come from

No government data file is in this folder. `src/engine/data/` holds rule tables we made from official documents, each with its link and date in `src/engine/data/sources.ts`. The app shows them on the page "Where the rules come from".

| What | Source | Terms |
|---|---|---|
| 206 checklist items and severities (`deficiencies.ts`) | HUD's NSPIRE voucher inspection form, dated 2024-09-24, from the copy published by the Pennsylvania Department of Community and Economic Development | The words are HUD's. Works of the US government have no US copyright (17 U.S.C. 105). A lawyer should confirm this for the owner |
| 46 life-threatening items, used to cross-check the table | 91 FR 19193, Table 65 | US government work |
| Deadlines and stopped payments | 24 CFR 982.404, Notice PIH 2026-18 | US government work |
| Lead paint: homes built before 1978, children under 6, project-based homes, small areas | 24 CFR 35.110, 35.1200, 35.700 and 35.1350(d), 42 U.S.C. 4851b(27) | US government work |
| Differences in San Bernardino County, Sonoma County, Rhode Island and San Diego (`local.ts`) | Each housing authority's own document | Facts only, in our words, except the item wording for San Bernardino and Sonoma, which is short and names its source |
| Questions, "how to check" and repair advice (`checks.ts`) | Written for this product | Ours |
| 88 labelled lines (`tests/eval/letter-lines.ts`) | Short lines from the San Diego Housing Commission and RIHousing landlord guides, labelled by hand | Used only to test. Not shown in the product |
| Sample homes, names, letters and pictures | Made up and drawn for this product | Ours |
| Barlow, Barlow Semi Condensed | @fontsource packages | SIL Open Font License 1.1 |
| pdf-lib | npm | MIT |

The rest of the packages are listed in `package.json` with their own licences.
