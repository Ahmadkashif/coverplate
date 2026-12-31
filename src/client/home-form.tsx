"use client";
import { useState } from "react";
import type { Profile } from "@/engine/types";
import { STATES, ZONES } from "@/product/zones";
import { Field, Form } from "./form";
import { send } from "./send";

export type LocalChoice = { id: string; name: string; place: string; says: string[] };
export type HomeGiven = { id: string; name: string; address: string; profile: Profile; rules: string; zone: string; inspectionOn: string | null };
const has: [keyof Profile, string, string?][] = [
  ["fuelBurning", "Something that burns gas, oil, wood or propane", "A furnace, water heater, stove, fireplace or attached garage. This decides where carbon monoxide alarms go."],
  ["fireplace", "A fireplace or wood stove"], ["airConditioning", "Air conditioning you supply"], ["basement", "A basement or crawl space you can enter"], ["fence", "A fence or gate"], ["extinguisher", "Fire extinguishers you supply"],
  ["sprinklers", "Fire sprinklers"], ["callForAid", "Pull cords or buttons that call for help"], ["fireEscape", "A fire escape"], ["elevator", "An elevator"], ["trashChute", "A trash chute"], ["parkingLot", "A parking lot"], ["retainingWall", "A retaining wall"],
];
const ZONE_OF: Record<string, string> = { AK: "America/Anchorage", AZ: "America/Phoenix", HI: "Pacific/Honolulu", PR: "America/Puerto_Rico", VI: "America/Puerto_Rico", GU: "Pacific/Guam", MP: "Pacific/Guam", AS: "Pacific/Pago_Pago" };
for (const s of "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI".split(" ")) ZONE_OF[s] = "America/Chicago";
for (const s of "CO ID MT NM UT WY".split(" ")) ZONE_OF[s] = "America/Denver";
for (const s of "CA NV OR WA".split(" ")) ZONE_OF[s] = "America/Los_Angeles";

export function HomeForm({ home, locals }: { home?: HomeGiven; locals: LocalChoice[] }) {
  const p = home?.profile;
  const [state, setState] = useState(p?.state ?? "");
  const [zone, setZone] = useState(home?.zone ?? "America/New_York");
  const [rules, setRules] = useState(home?.rules ?? "hud");
  const [building, setBuilding] = useState<string>(p?.building ?? "house");
  const chosen = locals.find((l) => l.id === rules);
  return (
    <Form className="wide" button={home ? "Save changes" : "Add this home"} action={async (v, f) => {
      const n = (k: string) => Number(v[k]);
      const on = (k: string) => (f.elements.namedItem(k) as HTMLInputElement | null)?.checked ?? false;
      const profile = {
        building: v.building, bedrooms: n("bedrooms"), bathrooms: n("bathrooms"), levels: n("levels"), yearBuilt: v.yearBuilt ? n("yearBuilt") : null, childUnder6: on("childUnder6"), programme: v.programme, garage: v.garage, dryer: v.dryer, waterHeater: v.waterHeater, state: v.state,
        ...Object.fromEntries(has.map(([k]) => [k, on(k)])),
      };
      const body = { name: v.name, address: v.address, profile, rules: v.rules, zone: v.zone, inspectionOn: v.inspectionOn || null };
      const out = home ? (await send(`/api/homes/${home.id}`, body, "PATCH"), home) : (await send<{ home: { id: string } }>("/api/homes", body)).home;
      window.location.assign(`/app/homes/${out.id}`);
    }}>
      <fieldset><legend>Which home is it?</legend>
        <Field label="Short name" name="name" defaultValue={home?.name} maxLength={120} hint="What you call it, such as Maple Street or Unit 2." />
        <Field label="Address (optional)" name="address" required={false} defaultValue={home?.address} maxLength={300} />
        <p data-part="field"><label htmlFor="state">State or territory</label><select id="state" name="state" required value={state} onChange={(e) => { setState(e.target.value); setZone(ZONE_OF[e.target.value] ?? "America/New_York"); }}><option value="" disabled>Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></p>
        <p data-part="field"><label htmlFor="zone">Time zone</label><select id="zone" name="zone" value={zone} onChange={(e) => setZone(e.target.value)}>{ZONES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select><small>Repair deadlines use this clock.</small></p>
        <p data-part="field"><label htmlFor="rules">Housing authority</label><select id="rules" name="rules" value={rules} onChange={(e) => setRules(e.target.value)}>{locals.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></p>
        {chosen && <div className="quiet">{chosen.says.map((x) => <p key={x}>{x}</p>)}</div>}
        <Field label="Inspection date, if you have one" name="inspectionOn" type="date" required={false} defaultValue={home?.inspectionOn ?? ""} />
      </fieldset>
      <fieldset><legend>What is it like?</legend>
        <p className="quiet">Your answers decide which questions you get, so you aren&apos;t asked about things this home doesn&apos;t have.</p>
        <p data-part="field"><label htmlFor="building">Building</label><select id="building" name="building" value={building} onChange={(e) => setBuilding(e.target.value)}><option value="house">A house on its own, or a row house</option><option value="multi">One of two or more homes in a building</option></select></p>
        <div className="three">
          <Field label="Bedrooms" name="bedrooms" type="number" min={0} max={8} defaultValue={p?.bedrooms ?? 3} hint="0 for a studio" />
          <Field label="Bathrooms" name="bathrooms" type="number" min={1} max={6} defaultValue={p?.bathrooms ?? 1} />
          <Field label="Floors" name="levels" type="number" min={1} max={5} defaultValue={p?.levels ?? 1} hint="Count a basement" />
        </div>
        <Field label="Year built, if you know it" name="yearBuilt" type="number" min={1700} max={2100} required={false} defaultValue={p?.yearBuilt ?? ""} hint="Lead paint rules apply to homes built before 1978. If you leave this empty, we ask the lead questions." />
        <label className="tick"><input type="checkbox" name="childUnder6" defaultChecked={p?.childUnder6 ?? false} /> <span>A child under 6 lives here, or will</span></label>
        <p data-part="field"><label htmlFor="waterHeater">Water heater</label><select id="waterHeater" name="waterHeater" defaultValue={p?.waterHeater ?? "gas"}><option value="gas">Gas or oil</option><option value="electric">Electric</option><option value="out-of-reach">Not in this home, or locked away</option></select></p>
        <p data-part="field"><label htmlFor="dryer">Clothes dryer you supply</label><select id="dryer" name="dryer" defaultValue={p?.dryer ?? "none"}><option value="none">None</option><option value="electric">Electric</option><option value="gas">Gas</option></select></p>
        <p data-part="field"><label htmlFor="garage">Garage</label><select id="garage" name="garage" defaultValue={p?.garage ?? "none"}><option value="none">None</option><option value="attached">Attached to the home</option><option value="detached">On its own</option></select></p>
        <p data-part="field"><label htmlFor="programme">Kind of voucher</label><select id="programme" name="programme" defaultValue={p?.programme ?? "hcv"}><option value="hcv">The tenant&apos;s own voucher (most common)</option><option value="pbv">Project-based: the voucher belongs to the building</option></select></p>
      </fieldset>
      <fieldset><legend>Does it have any of these?</legend>{has.map(([k, label, hint]) => <label key={k} className="tick"><input type="checkbox" name={k} defaultChecked={(p?.[k] as boolean | undefined) ?? k === "fuelBurning"} /> <span>{label}{hint && <small>{hint}</small>}</span></label>)}</fieldset>
    </Form>
  );
}
