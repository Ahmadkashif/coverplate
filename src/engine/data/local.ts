// What a few housing authorities do differently from HUD's checklist. Only rules read in the authority's own document.
import type { Area, Deficiency, Severity } from "../types.ts";

export type LocalRules = {
  id: string;
  name: string;
  place: string;
  source: string;
  /** Another page of the authority that holds part of `says`. */
  also?: string;
  /** Deficiencies this authority treats differently. */
  changes: { def: string; area: Area; severity: Severity }[];
  /** Deficiencies that are not on HUD's checklist. */
  adds: Deficiency[];
  /** When stopped payments begin, if the authority's document says. */
  stop: "first-of-next-month" | "ask";
  /** Days without a pass before the contract ends, if the document says. */
  endsAfterDays: number | null;
  /** A sentence that changes on a day is written both ways. */
  says: (string | { from: string; before: string; after: string })[];
  /** Its own document says that it already inspects by NSPIRE. */
  moved?: true;
};

export const localRules: LocalRules[] = [
  {
    id: "hud", name: "HUD's checklist, no local changes", place: "Anywhere in the United States", source: "checklist",
    changes: [], adds: [], stop: "ask", endsAfterDays: 60,
    says: ["Use this if your housing authority is not in the list. Then ask it whether it adds anything to HUD's checklist."],
  },
  {
    id: "san-bernardino", name: "Housing Authority of the County of San Bernardino", place: "San Bernardino County, California", source: "sanbernardino",
    changes: [
      { def: "entry.not-secure", area: "unit", severity: "life" },
      { def: "firedoor.wont-open", area: "unit", severity: "life" },
      { def: "toilet.only-broken", area: "unit", severity: "life" },
    ],
    adds: [
      { id: "local.sb.co-level", item: "Carbon Monoxide", text: "Carbon monoxide alarm missing or not functioning on level with no sleeping rooms.", severity: { unit: "severe", inside: "severe" }, local: "san-bernardino" },
      { id: "local.sb.exterior-door", item: "Door - Entry", text: "Exterior doors must be rated for exterior use, such as metal or solid core.", severity: { unit: "moderate", inside: "moderate" }, local: "san-bernardino" },
      { id: "local.sb.cooling", item: "HVAC", text: "No cooling system installed in unit, required based on zip code.", severity: { unit: "moderate" }, local: "san-bernardino" },
      { id: "local.sb.straps", item: "Water Heater", text: "Missing or unsecured earthquake strap(s), requires minimum of 2 properly rated straps securing tank.", severity: { unit: "moderate", inside: "moderate", outside: "moderate" }, local: "san-bernardino" },
    ],
    stop: "ask", endsAfterDays: 60,
    says: [
      "Three items are treated as life-threatening here: an entry door that can't be secured, a fire door that won't open, and an only toilet that doesn't work.",
      "Four items are added: a carbon monoxide alarm on floors without bedrooms, exterior-rated entry doors, cooling in some zip codes, and two earthquake straps on the water heater.",
    ],
  },
  {
    id: "sonoma", name: "Sonoma County Housing Authority", place: "Sonoma County, California", source: "sonoma",
    changes: [{ def: "heater.no-hot", area: "unit", severity: "life" }],
    adds: [
      { id: "local.so.utilities", item: "Utilities", text: "Utilities not in service, including no running hot water.", severity: { unit: "life" }, local: "sonoma" },
      { id: "local.so.glass", item: "Broken Glass", text: "Broken glass where someone could be injured.", severity: { unit: "life", inside: "life", outside: "life" }, local: "sonoma" },
    ],
    stop: "first-of-next-month", endsAfterDays: null,
    says: [
      "Utilities that are off, no hot water, and broken glass that could hurt someone are treated as life-threatening here.",
      "Stopped payments start on the first of the month after the repair deadline.",
    ],
  },
  {
    id: "rhode-island", name: "RIHousing", place: "Rhode Island", source: "rhodeisland", moved: true,
    changes: [], adds: [], stop: "first-of-next-month", endsAfterDays: 90,
    says: [
      "Payments stop from the month after the repair deadline and are not paid back.",
      "More than 90 days without payments ends the contract.",
      "Rent is not stopped for items that are the tenant's responsibility.",
    ],
  },
  {
    id: "san-diego", name: "San Diego Housing Commission", place: "City of San Diego, California", source: "sandiego", also: "sandiegodate",
    changes: [], adds: [], stop: "ask", endsAfterDays: 60,
    says: [
      { from: "2027-02-01", before: "Moves to the new standard on February 1, 2027.", after: "Has used the new standard since February 1, 2027." },
      "Its landlord guide asks for window screens with no damage over 1 inch, and handrails between 28 and 42 inches high on any run of 4 or more steps.",
    ],
  },
];
