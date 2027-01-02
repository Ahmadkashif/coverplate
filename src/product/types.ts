// What the database holds and what a request may send. Everything from outside goes through these.
import { z } from "zod";
import type { Answer, Profile, Severity, Trade } from "../engine/types.ts";
import { checks } from "../engine/data/checks.ts";
import { faultKey } from "../engine/plan.ts";
import { localRules } from "../engine/data/local.ts";
import { deficiencies } from "../engine/data/deficiencies.ts";
import { STATES, ZONES } from "./zones.ts";

export const id = z.string().regex(/^[\w-]{10,64}$/, "That id is not valid");
/** A real calendar date. */
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a full date").refine((d) => { const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d) && d >= "2000" && d < "2100"; }, "That date does not exist");
const instant = z.iso.datetime({ offset: true });
/** Not later than now, with five minutes for a phone whose clock is fast. */
const past = instant.refine((t) => Date.parse(t) < Date.now() + 5 * 60_000, "That time is in the future");
const yes = z.boolean();

export const ProfileIn = z.object({
  building: z.enum(["house", "multi"]), bedrooms: z.number().int().min(0).max(8), bathrooms: z.number().int().min(1).max(6), levels: z.number().int().min(1).max(5),
  yearBuilt: z.number().int().min(1700).max(2100).nullable(), childUnder6: yes, programme: z.enum(["hcv", "pbv"]), fuelBurning: yes, fireplace: yes,
  garage: z.enum(["none", "attached", "detached"]), dryer: z.enum(["none", "electric", "gas"]), waterHeater: z.enum(["gas", "electric", "out-of-reach"]),
  airConditioning: yes, basement: yes, callForAid: yes, sprinklers: yes, extinguisher: yes, elevator: yes, trashChute: yes, fireEscape: yes, fence: yes, parkingLot: yes, retainingWall: yes,
  state: z.enum(STATES),
}) satisfies z.ZodType<Profile>;

export const HomeIn = z.object({
  name: z.string().trim().min(1, "Give this home a name").max(120), address: z.string().trim().max(300).default(""), profile: ProfileIn,
  rules: z.enum(localRules.map((r) => r.id) as [string, ...string[]]), zone: z.enum(ZONES.map((z) => z[0]) as [string, ...string[]]), inspectionOn: day.nullable().default(null),
});
export const HomeChange = HomeIn.partial().extend({ archived: z.boolean().optional() });

const checkIds = new Set(checks.map((c) => c.id));
const defIds = new Set([...deficiencies, ...localRules.flatMap((r) => r.adds)].map((d) => d.id));
const faultKeys = new Set(checks.flatMap((c) => c.faults.map(faultKey)));
export const AnswerIn = z.object({
  placeId: z.string().regex(/^[a-z]+(-\d)?$/), checkId: z.string().refine((c) => checkIds.has(c), "Unknown question"), state: z.enum(["ok", "problem", "cant", "none"]),
  faults: z.array(z.string().refine((d) => defIds.has(d) || faultKeys.has(d), "Unknown item")).max(12), note: z.string().max(2000), photos: z.array(id).max(12), at: instant, by: z.string().max(100),
}) satisfies z.ZodType<Answer>;
export const WalkIn = z.object({ homeId: id, walkedOn: day, answers: z.array(AnswerIn).max(3000), finished: z.boolean() });

export const SEVERITIES = ["life", "severe", "moderate", "low"] as const;
export const TRADE_IDS = ["you", "handyman", "electrician", "plumber", "heating", "pest", "lead", "contractor", "fire", "elevator"] as const satisfies readonly Trade[];
export const RepairIn = z.object({
  title: z.string().trim().min(1, "Say what needs doing").max(300), fix: z.string().trim().max(1000).default(""), trade: z.enum(TRADE_IDS), severity: z.enum(SEVERITIES), place: z.string().trim().max(100).default(""),
});
export const RepairChange = z.object({
  title: RepairIn.shape.title, fix: z.string().trim().max(1000), trade: z.enum(TRADE_IDS), severity: z.enum(SEVERITIES), note: z.string().trim().max(2000),
  costCents: z.number().int().min(0).max(100_000_000).nullable(), done: z.boolean(),
}).partial();

export const LetterIn = z.object({
  notifiedAt: past, extendedTo: day.nullable().default(null),
  lines: z.array(z.object({ text: z.string().trim().min(1).max(500), def: z.string().refine((d) => defIds.has(d), "Unknown item").nullable(), severity: z.enum(SEVERITIES), trade: z.enum(TRADE_IDS) })).min(1, "Add at least one item from the letter").max(200),
});
export const LetterChange = z.object({ notifiedAt: past, extendedTo: day.nullable(), closed: z.boolean() }).partial();

export const HandoverIn = z.object({ name: z.string().trim().min(1, "Give the helper's name").max(100), message: z.string().trim().max(1000).default(""), repairIds: z.array(id).min(1, "Pick at least one repair").max(300) });
export const HelperReply = z.object({ repairId: id, done: z.boolean(), note: z.string().trim().max(1000).optional() });

type Times = { id: string; created_at: string; updated_at: string };
export type HomeRow = Times & { name: string; address: string; profile: string; rules: string; zone: string; inspection_on: string | null; archived_at: string | null };
export type WalkRow = Times & { home_id: string; walked_on: string; profile: string; rules: string; answers: string; /** Ids of photos taken off for good, as JSON. */ removed_photos: string; started_by: string; finished_at: string | null };
export type LetterRow = Times & { home_id: string; notified_at: string; extended_to: string | null; closed_at: string | null };
export type HandoverRow = Times & { name: string; message: string };
export type RepairRow = Times & {
  home_id: string; walk_id: string | null; letter_id: string | null; handover_id: string | null; key: string; def: string | null; item: string; title: string; fix: string; trade: Trade; severity: Severity;
  places: string; status: "open" | "done"; cost_cents: number | null; note: string; done_at: string | null; done_by: string | null; /** The first time it was marked as done. Stays when it is opened again. */ finished_at: string | null;
};
export type PhotoRow = { id: string; home_id: string; walk_id: string | null; repair_id: string | null; file_id: string; /** The day of its walk, once that walk was deleted. */ walked_on: string | null; /** Set on a photo that a repair had while it was marked as done. */ proof_at: string | null; created_by: string; created_at: string };

/** What a phone keeps so a walk can start with no signal. */
export type Pack = {
  workspace: { id: string; name: string; user: string; sample: boolean };
  homes: { id: string; name: string; address: string; profile: Profile; rules: string; zone: string }[];
  walks: { id: string; homeId: string; walkedOn: string; profile: Profile; rules: string; answers: Answer[]; finished: boolean }[];
};
