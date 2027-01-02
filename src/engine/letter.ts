// Reads the lines of a failed-inspection letter and suggests which item on HUD's checklist each one means.
// It only suggests. The landlord picks, and can always keep the inspector's own words with no match.
import type { Deficiency } from "./types.ts";
import { deficiencies } from "./data/deficiencies.ts";
import { checks } from "./data/checks.ts";
import { rulesFor } from "./plan.ts";

const STOP = new Set("a an the is are was were be been of on in at to for and or not no it its this that with by from as any all more than has have does do must should required require need needed properly proper least one per other such so may can cannot there where which when if unit dear property owner landlord tenant sincerely regards kind".split(" "));

/** Inspectors' words on the left, the checklist's or our own words on the right. */
const SAME: [RegExp, string][] = [
  [/\bsmoke (detector|alarm)s?\b/g, "smokealarm"], [/\b(carbon monoxide|co) (detector|alarm)s?\b|\bco\b|\bcarbon monoxide\b/g, "coalarm"],
  [/\b(tpr|t&p|t and p|(temperature )?pressure relief( valve)?|relief valve)\b/g, "tpr"], [/\bdischarge (tube|line|pipe|piping)\b/g, "dischargepipe"],
  [/\b(range|stove|oven|cooktop|cook top)s?\b/g, "cookingappliance stove"], [/\bcooking appliances?\b/g, "cookingappliance"],
  [/\b(refrigerator|fridge)s?\b/g, "refrigerator"], [/\b(hot water (tank|heater)|water heater)s?\b/g, "waterheater"],
  [/\b(receptacle|outlet|plug)s?\b(?! overflow)/g, "outlet"], [/\bground fault( circuit interrupter)?\b|\bgfi\b|\bgfci\b/g, "gfci"],
  [/\b(electrical |service |breaker )+(panel|box)\b|\bbreaker box\b|\bfuse box\b/g, "servicepanel"],
  [/\b(knock ?outs?|open (breaker|fuse)\S* (port|slot)s?|romex|sheathing|bare wires?|exposed (wire|wiring|conductor)s?|interior cover|wire connections?|electrical conductor)\b/g, "exposedconductor"],
  [/\bexposed electrical conductor\b/g, "exposedconductor"],
  [/\b(sleeping room|bedroom)s?\b/g, "bedroom"], [/\b(egress|way out|exit path|exit route|dual.?(side)?.*key.*lock\w*|double.?key\w* .*lock\w*)\b/g, "egress"],
  [/\b(obstruct|block|imped)\w*\b/g, "blocked"], [/\b(clog|restrict|kink|crush)\w*\b/g, "restricted"],
  [/\b(inoperable|inoperative|non.?functional|not (functioning|functional|working|operating|operational|operate)|(does|do|did) ?n.t (work|function|operate)|(does|do) not (work|function|operate|respond)|won.t work|broken|out of order|unlit)\b/g, "inoperable"],
  [/\b(detached|disconnected|not vented|not connected|came off)\b/g, "detached"], [/\b(missing|absent|not present|not installed|not in place|gone|none)\b/g, "missing"],
  [/\b(crack|damag|deteriorat|torn|ripp)\w*\b/g, "damaged"], [/\b(loose|not secure(ly)? (attached|mounted)?|unsecured|wobbl\w*)\b/g, "loose"],
  [/\b(leak|drip)\w*\b/g, "leak"], [/\b(mildew|mold|mould)\b/g, "mold"], [/\b(cockroach|roach)(es)?\b/g, "roach"], [/\b(mouse|mice)\b/g, "mice"], [/\brats?\b/g, "rat"], [/\bbed ?bugs?\b/g, "bedbug"],
  [/\b(tub|bathtub|shower|diverter)s?\b/g, "bathtub"], [/\b(cooling|air condition\w*|a\/?c)\b/g, "airconditioning"], [/\b(ventless|unvented)\b/g, "unvented"],
  [/\b(heating source|heater|furnace|boiler|heat|heating)\b/g, "heat"], [/\b(baseboard|radiator)\b/g, "heat shield"], [/\bflue|vent stack|misaligned\b/g, "flue"],
  [/\b(aux|auxiliary|emergency|back ?up) (light|lighting)s?\b/g, "auxiliarylight"], [/\bexit (sign|light)s?\b/g, "exitsign"], [/\bgauge|overcharged|undercharged|recharge\b/g, "charge gauge"],
  [/\b(fire )?extinguishers?\b/g, "fireextinguisher"], [/\b(sprinkler|escutcheon)s?( heads?)?\b/g, "sprinkler"], [/\bfire (labeled |rated )?doors?\b/g, "firedoor"],
  [/\b(front|entry|unit|exterior|building|back|rear|security) doors?\b|\bdoors\b.*\bunit doors\b/g, "entrydoor"], [/\b(weather ?strip\w*|seals?|gasket)\b/g, "seal"], [/\b(latch|lock|deadbolt|secured)\w*\b/g, "lock"],
  [/\b(railing|hand ?rail)s?\b/g, "handrail"], [/\bguard ?rails?\b/g, "guardrail"], [/\b(grippable|graspable|gripped|grasped)\b/g, "grip"],
  [/\b(chipp|peel|bubbl|flak)\w*( paint)?\b/g, "peeling paint"], [/\b(pre.?1978|lead)\b/g, "lead"], [/\b(windowsill|window sill)s?\b/g, "sill"],
  [/\b(storm water sewer|storm drain|storm sewer)s?\b/g, "runoff drain"], [/\b(sanitary sewer|sewer|sewage|clean ?out)s?\b/g, "sewage"], [/\b(garbage|rubbish|trash|litter|debris|overflow\w*)\b/g, "trash litter"],
  [/\b(faucet|tap|hose bib|spigot|pipe|pipes|plumbing)s?\b/g, "plumbing"], [/\b(soffit|fascia|eaves?)\b/g, "soffit"], [/\b(downspout|gutter)s?\b/g, "gutter"],
  [/\b(pull cord|call.for.(aid|help)|emergency cord)s?\b/g, "callforaid"], [/\btied( short| up)?\b/g, "blocked"], [/\bself.?clos\w*\b/g, "selfclose"], [/\b(propped( open)?|prop(ping)? open|kickstand|wedge)\b/g, "propped"],
  [/\b(address|house number)s?\b/g, "address"], [/\b(sagging|deflect\w*|bulg\w*)\b/g, "sagging"], [/\b(18|eighteen) ?(inches|inch|in|")/g, "18inch"], [/\b(3|three) ?(feet|foot|ft|')/g, "3feet"],
];

export function words(text: string): string[] {
  let t = ` ${text.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"')} `;
  for (const [re, to] of SAME) t = t.replace(re, ` ${to} `);
  return t.split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(?<![su])s$/, "") : w));
}

type Doc = { def: Deficiency; tf: Map<string, number>; length: number };
const cache = new Map<string, { docs: Doc[]; idf: Map<string, number>; mean: number }>();

function index(localId: string) {
  const old = cache.get(localId);
  if (old) return old;
  const said = new Map<string, string[]>();
  for (const c of checks) for (const f of c.faults) if (f.retired !== "misfiled") said.set(f.def, [...(said.get(f.def) ?? []), f.say]);
  const docs = [...deficiencies, ...rulesFor(localId).adds].map((def): Doc => {
    const tf = new Map<string, number>();
    // The heading says what the thing is, so it counts more than the rest.
    const parts: [string, number][] = [[def.item, 2], [def.text, 1], [[...new Set(said.get(def.id) ?? [])].join(" "), 0.7]];
    let length = 0;
    for (const [text, weight] of parts) for (const w of words(text)) { tf.set(w, (tf.get(w) ?? 0) + weight); length += weight; }
    return { def, tf, length };
  });
  const idf = new Map<string, number>();
  for (const d of docs) for (const w of d.tf.keys()) idf.set(w, (idf.get(w) ?? 0) + 1);
  for (const [w, n] of idf) idf.set(w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)));
  const made = { docs, idf, mean: docs.reduce((n, d) => n + d.length, 0) / docs.length };
  cache.set(localId, made);
  return made;
}

export type Match = { def: string; item: string; text: string; score: number };

/** The best few matches, best first. Empty when nothing on the checklist shares a telling word. */
export function matchLine(line: string, localId = "hud", limit = 5): Match[] {
  const { docs, idf, mean } = index(localId);
  const asked = [...new Set(words(line))].filter((w) => idf.has(w));
  return docs.map(({ def, tf, length }) => {
    let score = 0;
    for (const w of asked) { const f = tf.get(w); if (f) score += idf.get(w)! * (f * 2.2) / (f + 1.2 * (0.6 + 0.4 * length / mean)); }
    return { def: def.id, item: def.item, text: def.text, score };
  }).filter((m) => m.score > 1.5).sort((a, b) => b.score - a.score || a.def.localeCompare(b.def)).slice(0, limit);
}

/** Splits pasted text into separate items. Greetings and page furniture are left for the person to untick. */
export function splitLetter(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim().slice(0, 500);
    if (!line) { out.push(""); continue; }
    const bullet = /^([-*•▪◦]|\(?\d{1,3}[.)])\s+/.test(line);
    const last = out[out.length - 1];
    // A wrapped line starts in lower case and carries on from the one above.
    if (!bullet && last && /^[a-z(]/.test(line)) out[out.length - 1] = `${last} ${line}`;
    else out.push(line.replace(/^([-*•▪◦]|\(?\d{1,3}[.)])\s+/, ""));
  }
  return out.filter((l) => /[a-z]{3}/i.test(l)).slice(0, 200);
}
