import { saysOn } from "../engine/change.ts";
import { localRules } from "../engine/data/local.ts";
import type { HomeGiven, LocalChoice } from "../client/home-form.tsx";
import { profileOf } from "./homes.ts";
import type { HomeRow } from "./types.ts";
export const localChoices = (day: string): LocalChoice[] => localRules.map((r) => ({ id: r.id, name: r.name, place: r.place, says: saysOn(r, day) }));
export const given = (h: HomeRow): HomeGiven => ({ id: h.id, name: h.name, address: h.address, profile: profileOf(h), rules: h.rules, zone: h.zone, inspectionOn: h.inspection_on });
