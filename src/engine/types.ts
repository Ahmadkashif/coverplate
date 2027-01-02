// The shapes the engine works with. No web code and no imports from a framework in this folder.

export type Severity = "life" | "severe" | "moderate" | "low";
export type Area = "unit" | "inside" | "outside";

export type Deficiency = {
  id: string;
  /** The heading HUD lists it under. */
  item: string;
  /** HUD's own words. */
  text: string;
  /** How serious HUD says it is, for each area where it applies. */
  severity: Partial<Record<Area, Severity>>;
  /** True when the home must have this thing at all, under 24 CFR 5.703. */
  required?: boolean;
  /** Set when a housing authority added it and HUD's checklist does not have it. */
  local?: string;
};

export type Source = { id: string; title: string; publisher: string; url: string; date: string; read: string; note?: string };

export type Profile = {
  building: "house" | "multi";
  bedrooms: number;
  bathrooms: number;
  /** Floors inside the home, counting a basement. */
  levels: number;
  yearBuilt: number | null;
  childUnder6: boolean;
  programme: "hcv" | "pbv";
  /** Anything in or attached to the home that burns gas, oil, wood or propane. */
  fuelBurning: boolean;
  fireplace: boolean;
  garage: "none" | "attached" | "detached";
  dryer: "none" | "electric" | "gas";
  waterHeater: "gas" | "electric" | "out-of-reach";
  airConditioning: boolean;
  basement: boolean;
  /** Pull cords or buttons that call for help. */
  callForAid: boolean;
  sprinklers: boolean;
  /** Fire extinguishers the owner supplies. Ones the tenant owns are not inspected. */
  extinguisher: boolean;
  elevator: boolean;
  trashChute: boolean;
  fireEscape: boolean;
  fence: boolean;
  parkingLot: boolean;
  retainingWall: boolean;
  /** Two-letter state or territory. */
  state: string;
};

export type PlaceKind =
  | "arrival" | "living" | "kitchen" | "bathroom" | "bedroom" | "hall" | "laundry" | "systems" | "garage" | "shared" | "outside";

export type Place = { id: string; kind: PlaceKind; name: string; area: Area };

/** One thing the person looks at. The question is worded so that "yes" means it is fine. */
export type Check = {
  id: string;
  places: PlaceKind[];
  ask: string;
  /** A function when the words depend on what we know about the home. */
  how: string | ((p: Profile) => string);
  /** What can be wrong, in plain words, and the deficiency it means. */
  faults: Fault[];
  when?: (p: Profile, place: Place) => boolean;
  trade: Trade;
  /** Where the "how" text comes from, when it is not the deficiency text itself. */
  source?: string | string[] | ((p: Profile) => string[]);
  photo?: string;
};

export type Fault = {
  /** What an answer stores. Left out when it is the deficiency itself. */
  key?: string;
  /**
   * No longer offered. Answers saved with it keep these words, so a finished report never changes.
   * "reworded" words still mean this deficiency, so they help to read letters. "misfiled" ones belonged to another.
   */
  retired?: "reworded" | "misfiled";
  say: string;
  def: string;
  fix: string;
  when?: (p: Profile, place: Place, date: string) => boolean;
  /** This fault needs a different trade from the rest of the check. */
  trade?: Trade;
};

export type Trade = "you" | "handyman" | "electrician" | "plumber" | "heating" | "pest" | "lead" | "contractor" | "fire" | "elevator";

export type AnswerState = "ok" | "problem" | "cant" | "none";

export type Answer = {
  placeId: string;
  checkId: string;
  state: AnswerState;
  faults: string[];
  note: string;
  photos: string[];
  /** When the person tapped it, on their own phone. */
  at: string;
  by: string;
};

export type Finding = {
  key: string;
  placeId: string;
  placeName: string;
  area: Area;
  checkId: string;
  def: string;
  item: string;
  official: string;
  say: string;
  fix: string;
  trade: Trade;
  severity: Severity;
  /** HUD's severity when a housing authority treats it more seriously. */
  hudSeverity?: Severity;
  likelyFail: boolean;
  local?: string;
  note: string;
  photos: string[];
  source: string;
};
