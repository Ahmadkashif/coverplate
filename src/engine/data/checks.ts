// The walk: one plain question at a time. Every fault points at the deficiency it means on HUD's checklist.
// "How" text marked with a source comes from that document. The rest restates the deficiency itself.
import type { Check, PlaceKind, Profile } from "../types.ts";
import { heatSeason, leadApplies, leadSources, leadWhy, needsPermanentHeat } from "../rules.ts";

const rooms: PlaceKind[] = ["living", "bedroom"];
const allIndoors: PlaceKind[] = ["living", "kitchen", "bathroom", "bedroom", "hall", "laundry", "systems", "garage", "shared"];
const multi = (p: Profile) => p.building === "multi";
const fuel = (p: Profile) => p.fuelBurning || p.fireplace || p.garage === "attached" || p.waterHeater === "gas" || p.dryer === "gas";

export const checks: Check[] = [
  // Getting in
  {
    id: "address", places: ["outside"], trade: "you",
    ask: "Can you read the address from the street?",
    how: "Stand where an ambulance would stop. The number should be there, whole and easy to read.",
    faults: [{ say: "The number is missing, broken or hard to read", def: "address.unreadable", fix: "Put up clear house or unit numbers that can be read from the street." }],
  },
  {
    id: "entry-works", places: ["arrival"], trade: "handyman",
    ask: "Does the entry door open, close and lock the way it should?",
    how: "Open it fully. Let it close. Turn every lock. Check front and back doors.",
    faults: [
      { say: "The door is missing", def: "entry.missing", fix: "Fit an entry door today. The home can't be left without one." },
      { say: "It won't open", def: "entry.wont-open", fix: "Free or rehang the door so it opens fully." },
      { say: "It won't close", def: "entry.wont-close", fix: "Adjust the hinges, strike or frame so the door closes." },
      { say: "It won't lock", def: "entry.not-secure", fix: "Repair or replace the lock so the door can be secured." },
      { say: "It has a self-closer that is broken or gone", def: "entry.self-closer", fix: "Repair or replace the self-closing hinge or arm." },
    ],
  },
  {
    id: "entry-sound", places: ["arrival"], trade: "handyman",
    ask: "Is the entry door whole, with a good frame and seal?",
    how: "Look for holes right through, peeling layers and broken trim. San Diego's guide allows no gap wider than a quarter inch at the weatherstrip. A door that was made without a seal doesn't need one, as long as no water gets in.",
    source: ["sandiego", "workbook"],
    faults: [
      { retired: "reworded", say: "A hole, split or crack goes right through", def: "entry.hole", fix: "Patch it solidly or replace the door." },
      { key: "entry.hole@2", say: "A hole or crack a quarter inch wide or more goes right through, or glass in or beside the door is broken or missing", def: "entry.hole", fix: "Patch it solidly, replace the glass or replace the door." },
      { say: "The entry door isn't an exterior-rated door", def: "local.sb.exterior-door", fix: "Fit a metal or solid core exterior door." },
      { retired: "reworded", say: "The surface is peeling or coming apart", def: "entry.surface", fix: "Re-glue and refinish the surface, or replace the door." },
      { key: "entry.surface@2", say: "The surface is coming apart over 2 inches or more, or enough to weaken the door", def: "entry.surface", fix: "Re-glue and refinish the surface, or replace the door." },
      { say: "The frame, threshold or trim is damaged or missing", def: "entry.frame", fix: "Repair or replace the damaged frame, threshold or trim." },
      { retired: "reworded", say: "The seal or weatherstrip is damaged or missing", def: "entry.seal", fix: "Fit new weatherstripping." },
      { key: "entry.seal@2", say: "The seal or weatherstrip is damaged or gone, and there is a gap of a quarter inch or a sign of water", def: "entry.seal", fix: "Fit new weatherstripping." },
      { say: "A small part is broken, but the door still works", def: "entry.part-minor", fix: "Replace the broken part when you can." },
    ],
  },
  {
    id: "fire-door", places: ["arrival", "shared"], trade: "contractor", when: multi,
    ask: "If a door has a fire label, does it close and latch by itself?",
    how: "Look for a small metal tag on the edge of the door or frame. No label means this doesn't apply. Open it and let go. Nothing should hold it open.",
    source: "sandiego",
    faults: [
      { say: "A fire door is missing", def: "firedoor.missing", fix: "Replace it with a fire-rated door." },
      { say: "It won't open", def: "firedoor.wont-open", fix: "Repair the door so it opens fully." },
      { say: "It doesn't close and latch by itself", def: "firedoor.wont-latch", fix: "Repair the closer or latch so the door shuts and latches unaided." },
      { say: "It has a hole or damage", def: "firedoor.hole", fix: "Have the door repaired or replaced with a rated one." },
      { say: "Its seal is damaged or missing", def: "firedoor.seal", fix: "Replace the fire seal." },
      { say: "Something is propping it open", def: "firedoor.propped", fix: "Take away the wedge, kickstand or object.", trade: "you" },
      { say: "It can't be locked or secured", def: "firedoor.not-secure", fix: "Repair the lock or latch." },
    ],
  },
  {
    id: "way-out", places: ["arrival", "hall", "shared"], trade: "you",
    ask: "Is the way out clear, from every room to the street?",
    how: "Walk it. Exit doors, halls and stairs must not be blocked by furniture, boxes, bikes or snow. Every exit door must open from inside without a key.",
    source: "workbook",
    faults: [
      { retired: "reworded", say: "Something blocks the way out", def: "egress.blocked", fix: "Clear the route now. Write to the tenant if the items are theirs." },
      { key: "egress.blocked@2", say: "Something blocks the way out, or an exit door needs a key from inside", def: "egress.blocked", fix: "Clear the route now. Write to the tenant if the items are theirs. Change a lock that needs a key from inside." },
    ],
  },

  // Alarms
  {
    id: "smoke-place", places: ["living", "bedroom", "hall", "systems", "shared"], trade: "electrician",
    when: (_p, place) => place.kind !== "systems" || /basement/i.test(place.name),
    ask: "Is there a smoke alarm where one is needed here?",
    how: "The home needs one on every level, one inside each bedroom, and one within 21 feet of each bedroom door. If a door separates the hall alarm from the living area, the living area needs one too.",
    source: "condition",
    faults: [{ say: "An alarm is missing here", def: "smoke.missing", fix: "Fit an alarm today. It must be hardwired, or have a sealed 10-year battery." }],
    photo: "Show the alarm and where it sits in the room.",
  },
  {
    id: "smoke-works", places: ["living", "bedroom", "hall", "systems", "shared"], trade: "handyman",
    when: (_p, place) => place.kind !== "systems" || /basement/i.test(place.name),
    ask: "Press and hold the test button. Does the smoke alarm sound?",
    how: "Nothing should cover it. We suggest looking for paint, tape, a bag or a shower cap. An alarm with a battery you can swap no longer meets the 2024 federal law.",
    source: ["checklist", "notice"],
    faults: [
      { say: "No sound", def: "smoke.silent", fix: "Replace the alarm today with a hardwired or sealed 10-year model." },
      { say: "It is covered or blocked", def: "smoke.blocked", fix: "Uncover it and test it again.", trade: "you" },
    ],
  },
  {
    id: "co", places: ["hall", "shared"], trade: "handyman", when: fuel,
    ask: "Is there a working carbon monoxide alarm near the bedrooms?",
    how: "You need one if anything here burns fuel, or if a garage is attached. San Diego's guide looks for it near the bedroom doors. Press its test button.",
    source: "sandiego",
    faults: [
      { say: "There isn't one, or it is in the wrong place", def: "co.missing", fix: "Fit a carbon monoxide alarm near the bedrooms today." },
      { say: "It makes no sound when tested", def: "co.silent", fix: "Replace the alarm today." },
      { say: "It is covered or blocked", def: "co.blocked", fix: "Uncover it and test it again.", trade: "you" },
    ],
  },

  // Power and light, every room
  {
    id: "outlets", places: allIndoors, trade: "electrician",
    ask: "Are all outlets, switches and covers whole, with no bare wire?",
    how: "Look for missing or broken cover plates, burn marks, open boxes and loose wires. An inspector's workbook prints HUD's words: a gap wider than half an inch counts, and so does a wire that shows. A hairline crack alone isn't named there. Changing the cover settles it. Don't touch bare wire.",
    source: "workbook",
    faults: [
      { retired: "misfiled", say: "An outlet, switch or its cover is broken", def: "elec.damaged", fix: "Replace the damaged outlet, switch or cover plate." },
      { key: "elec.damaged@2", say: "An outlet or switch is broken or burned", def: "elec.damaged", fix: "Stop using it. Have an electrician replace the outlet or switch." },
      { retired: "reworded", say: "A cover is missing, or bare wire can be reached", def: "elec.exposed", fix: "Keep people away. Turn that circuit off and have an electrician close it up." },
      { key: "elec.exposed@2", say: "A cover is missing, a gap is wider than half an inch, or a wire shows", def: "elec.exposed", fix: "Keep people away and turn that circuit off. Fit a new cover plate. If a wire is bare or loose, have an electrician do it." },
      { say: "Water is touching something electrical", def: "elec.water", fix: "Turn the power off at the panel. Stop the leak, then call an electrician." },
    ],
    photo: "Show the outlet or wire. Stay clear of it.",
  },
  {
    id: "outlet-test", places: ["living", "kitchen", "bathroom", "bedroom", "laundry", "shared"], trade: "electrician",
    ask: "Does an outlet tester show every outlet is live and wired right?",
    how: "Plug a three-light tester, sold at any hardware store, into each outlet. The card on it tells you what the lights mean. An outlet with no ground is accepted when a GFCI protects it. No tester? Tap Can't check.",
    source: "workbook",
    faults: [
      { say: "The tester shows bad wiring or no ground", def: "elec.miswired", fix: "Have an electrician correct the wiring or grounding." },
      { say: "An outlet is dead", def: "elec.dead", fix: "Check the breaker and the reset buttons first. If it is still dead, call an electrician." },
    ],
  },
  {
    id: "gfci", places: ["kitchen", "bathroom", "laundry", "systems", "garage", "outside"], trade: "electrician",
    ask: "Is every outlet within 6 feet of water protected by a GFCI?",
    how: "A GFCI outlet has Test and Reset buttons. One GFCI or breaker can protect others down the line, so test each outlet. San Diego's guide lists exceptions: an outlet only for a major appliance, one in another room, and one inside a closed cabinet under the counter.",
    source: "sandiego",
    faults: [
      { say: "An outlet near water has no GFCI protection", def: "gfci.unprotected", fix: "Have a GFCI outlet or breaker fitted." },
      { say: "The Test or Reset button doesn't work", def: "gfci.test-button", fix: "Replace the GFCI outlet or breaker." },
    ],
  },
  {
    id: "room-power", places: rooms, trade: "electrician",
    ask: "Does this room have two working outlets, or one outlet and a fixed light?",
    how: "Every room for living, sleeping, eating or cooking needs one or the other.",
    source: "condition",
    faults: [{ say: "It has fewer than that", def: "power.too-few", fix: "Have an outlet or a fixed light added." }],
  },
  {
    id: "lights", places: ["living", "bedroom", "hall", "laundry", "systems", "garage", "shared"], trade: "handyman",
    ask: "Do all fixed lights work, and are they firmly attached?",
    how: "Switch each one on. Put in a bulb if one is missing, since an empty socket can be marked as not working.",
    source: "standards",
    faults: [
      { say: "A light doesn't come on", def: "light.out", fix: "Try a new bulb first. If that fails, repair or replace the fixture." },
      { say: "A light is loose or hanging", def: "light.loose", fix: "Fasten the fixture securely." },
    ],
  },
  {
    id: "wet-lights", places: ["kitchen", "bathroom"], trade: "electrician",
    ask: "Is there a fixed light here that works and is firmly attached?",
    how: "The kitchen and each bathroom need a light fixed to the wall or ceiling. A lamp doesn't count.",
    source: "condition",
    faults: [
      { say: "There is no fixed light", def: "light.none", fix: "Have a light fixture installed." },
      { say: "The light doesn't come on", def: "light.out", fix: "Try a new bulb first. If that fails, repair or replace the fixture.", trade: "handyman" },
      { say: "The light is loose or hanging", def: "light.loose", fix: "Fasten the fixture securely.", trade: "handyman" },
    ],
  },

  // Surfaces, every room
  {
    id: "walls", places: allIndoors, trade: "handyman",
    ask: "Are the walls sound, with no holes bigger than 2 inches?",
    how: "Two inches is a little less than the width of a credit card. Many small holes count too, if together they pass 6 by 6 inches.",
    faults: [
      { say: "A hole wider than 2 inches, or many small ones", def: "wallin.hole", fix: "Patch and finish the wall." },
      { say: "Loose or peeling wall covering", def: "wallin.loose-cover", fix: "Refix or replace the loose covering." },
      { say: "The wall is bowed, rotted or giving way", def: "wallin.failing", fix: "Have the wall repaired and find the cause.", trade: "contractor" },
    ],
  },
  {
    id: "ceiling", places: allIndoors, trade: "handyman",
    ask: "Is the ceiling firm, with no holes, sagging or loose pieces?",
    how: "Look for bulges, cracks that hang, and stains that feel soft. A hole counts from 2 inches, or at any size when it opens to the outside.",
    source: "workbook",
    faults: [
      { retired: "reworded", say: "There is a hole", def: "ceiling.hole", fix: "Patch and finish the ceiling." },
      { key: "ceiling.hole@2", say: "There is a hole 2 inches wide or more, or one open to the outside", def: "ceiling.hole", fix: "Patch and finish the ceiling." },
      { say: "Part of the surface is loose or bulging", def: "ceiling.unstable", fix: "Take down the loose part and repair it. Look for a leak above." },
      { say: "Part of the ceiling is sagging or not doing its job", def: "ceiling.failing", fix: "Keep people out from under it. Have it repaired.", trade: "contractor" },
    ],
  },
  {
    id: "floor", places: allIndoors, trade: "handyman",
    ask: "Is the floor solid and covered, with nothing to trip on?",
    how: "Walk every part. Feel for soft spots. Look for bare subfloor, torn carpet and lifted edges. San Diego's guide uses three quarters of an inch as the trip point outside.",
    source: "sandiego",
    faults: [
      { say: "The bare subfloor shows", def: "floor.exposed", fix: "Replace the missing flooring." },
      { say: "The floor is soft, sloping or giving way", def: "floor.failing", fix: "Repair the floor and what holds it up.", trade: "contractor" },
      { say: "There is something to trip on", def: "trip.hazard", fix: "Flatten, fasten or remove it." },
    ],
  },
  {
    id: "sharp", places: allIndoors, trade: "handyman",
    ask: "Is the room free of broken glass and sharp edges?",
    how: "Check windows, mirrors, toilet lids, counters, vents and metal trim.",
    faults: [
      { say: "Something sharp could cut a person", def: "sharp.edge", fix: "Remove or cover it today, then replace the broken part." },
      { say: "Broken glass where someone could be hurt", def: "local.so.glass", fix: "Clear the glass and make it safe today, then replace it." },
    ],
  },
  {
    id: "paint-lead", places: ["living", "kitchen", "bathroom", "bedroom", "hall", "laundry", "shared"], trade: "lead", when: leadApplies,
    ask: "Is all the paint in good shape, with no peeling, chipping or rubbing?",
    how: (p) => `${leadWhy(p)} Check window sills, door frames and trim closely. Don't scrape or sand it.`,
    source: leadSources,
    faults: [
      { say: "Damaged paint, 2 square feet or less in this room, and no more than a tenth of any small part such as a sill", def: "lead.inside-small", fix: "Have the paint stabilized by someone trained in lead-safe work." },
      { say: "Damaged paint, more than that", def: "lead.inside-large", fix: "Use a lead-certified firm, and get the clearance test your housing authority asks for." },
    ],
  },
  {
    id: "mold", places: ["living", "kitchen", "bathroom", "bedroom", "laundry", "systems", "shared"], trade: "contractor",
    ask: "Is the room free of damp, leaks and anything that looks like mold?",
    how: "Check under sinks, around windows, behind the toilet and at ceiling corners. HUD sorts mold by how much is there. If you're between two sizes, pick the bigger one.",
    faults: [
      { say: "Damp patches, but no mold yet", def: "mold.damp", fix: "Find and stop the water. Dry the area fully." },
      { say: "Some mold", def: "mold.moderate", fix: "Stop the damp, clean it off, and replace anything soft that stays stained." },
      { say: "A lot of mold", def: "mold.high", fix: "Have it removed by a mold contractor and fix the damp." },
      { say: "Mold over a very large area", def: "mold.extreme", fix: "Call a mold contractor today. Ask the housing authority about moving the tenant while the work is done." },
      { say: "Rain or ground water is getting in", def: "water.outside-in", fix: "Repair the roof, wall, window or drain that lets water in." },
    ],
  },
  {
    id: "pests", places: ["kitchen", "bathroom", "bedroom", "living", "shared"], trade: "pest",
    ask: "Is the room free of roaches, mice, rats and bedbugs?",
    how: "Look for droppings, eggs, shed skins, gnaw marks and live pests. Check under the sink, behind the stove, and along mattress seams if the tenant agrees.",
    faults: [
      { say: "Signs of roaches", def: "pests.roach", fix: "Start a pest control plan and keep the paperwork." },
      { say: "Many roaches, or roaches in more than one place", def: "pests.roach-heavy", fix: "Start pest control now and keep the paperwork." },
      { say: "Signs of mice", def: "pests.mice", fix: "Start a pest control plan and seal the gaps they use." },
      { say: "Many mice", def: "pests.mice-heavy", fix: "Start pest control now and seal the gaps they use." },
      { say: "Signs of rats", def: "pests.rats", fix: "Start a pest control plan and seal the gaps they use." },
      { say: "Many rats", def: "pests.rats-heavy", fix: "Start pest control now and seal the gaps they use." },
      { say: "Signs of bedbugs", def: "pests.bedbug", fix: "Book a bedbug treatment and keep the paperwork." },
      { say: "Many bedbugs", def: "pests.bedbug-heavy", fix: "Book a bedbug treatment now and keep the paperwork." },
      { say: "Some other pest", def: "pests.other", fix: "Find out what it is and start a pest control plan." },
    ],
  },
  {
    id: "window", places: ["living", "kitchen", "bathroom", "bedroom", "hall", "laundry", "shared"], trade: "handyman",
    ask: "Do the windows open, stay open, close and lock?",
    how: "Try each one. Look for cracked glass and torn screens. If a screen was there before, it should be there now. No window? Tap Not here.",
    source: ["checklist", "standards"],
    faults: [
      { say: "One won't open or stay open", def: "window.wont-open", fix: "Free the sash or replace the balance so it opens and stays up." },
      { say: "One won't close", def: "window.wont-close", fix: "Repair the window so it closes fully." },
      { say: "One won't lock", def: "window.not-secure", fix: "Fit a new window lock." },
      { say: "Glass, screen or another part is damaged or missing", def: "window.damaged", fix: "Replace the glass, screen or part." },
    ],
  },
  {
    id: "door-room", places: ["living", "kitchen", "bedroom", "hall", "laundry"], trade: "handyman",
    ask: "Do the inside doors open and work?",
    how: "Try each room and closet door.",
    faults: [
      { say: "A door won't open", def: "door.wont-open", fix: "Free or rehang the door." },
      { retired: "reworded", say: "A door has a broken or missing part", def: "door.part", fix: "Replace the part when you can." },
      { key: "door.part@2", say: "A broken or missing part stops a door working well", def: "door.part", fix: "Replace the part when you can." },
      { say: "A closet or cabinet-style door is damaged", def: "door.other-part", fix: "Repair it when you can." },
    ],
  },
  {
    id: "bedroom-out", places: ["bedroom"], trade: "you",
    ask: "Can a person get out of this bedroom through the window?",
    how: "This applies on the third floor and below. A window air conditioner that is fixed in place counts as blocking it. Bars and locks must open from inside without a key. The tenant's own furniture isn't counted, but ask for a clear path.",
    source: "workbook",
    faults: [{ say: "The window or its path is blocked", def: "egress.bedroom", fix: "Clear the window today. Remove or change bars that don't open from inside." }],
  },

  // Heat and air
  {
    id: "heat", places: ["living"], trade: "heating", when: (p) => needsPermanentHeat(p),
    ask: "Does the fixed heating work and keep the home at 68 degrees or more?",
    how: "Turn the heat up and wait. Read a thermometer in the middle of the room. From October 1 to March 31 the inspector checks the temperature. A plug-in heater doesn't count.",
    source: ["checklist", "standards"],
    faults: [
      { say: "The heating doesn't work, or it's under 64 degrees inside", def: "heat.winter-out-or-cold", fix: "Call a heating contractor today.", when: (_p, _pl, d) => heatSeason(d) },
      { say: "The heating works, but it's 64 to 67.9 degrees inside", def: "heat.winter-cool", fix: "Have the heating serviced so it holds 68 degrees.", when: (_p, _pl, d) => heatSeason(d) },
      { say: "The fixed heating is broken, missing or was never put in", def: "heat.summer-out", fix: "Have it repaired or installed before October.", when: (_p, _pl, d) => !heatSeason(d) },
      { say: "Gas, power or water is turned off", def: "local.so.utilities", fix: "Have the service turned back on today.", trade: "you" },
    ],
    photo: "Show the thermometer reading.",
  },
  {
    id: "heater-safe", places: ["living", "bedroom", "hall", "shared"], trade: "heating",
    ask: "Are the heaters here safe, with covers on and nothing close to them?",
    how: "Keep anything that burns at least 3 feet away. Look for missing covers. Portable gas, oil or kerosene heaters with no vent are never allowed.",
    faults: [
      { say: "There is an unvented gas, oil or kerosene heater", def: "heat.unvented", fix: "Take it out today and give the tenant safe heat.", trade: "you" },
      { say: "Something that burns is within 3 feet of a heater", def: "flammable.near-heat", fix: "Move it at least 3 feet away now.", trade: "you" },
      { say: "A heater's safety cover is damaged or missing", def: "heat.shield", fix: "Replace the cover or shield." },
    ],
  },
  {
    id: "ac", places: ["living"], trade: "heating", when: (p) => p.airConditioning,
    ask: "Does the air conditioning cool the room?",
    how: "Run it for a few minutes. If you provide it, it has to work.",
    faults: [{ say: "It doesn't work", def: "ac.out", fix: "Have the cooling repaired or replaced." }],
  },
  {
    id: "ac-required", places: ["living"], trade: "heating", when: (p) => !p.airConditioning,
    ask: "Does your housing authority leave cooling optional at this address?",
    how: "San Bernardino County requires cooling in some zip codes. Ask before the inspection.",
    source: "sanbernardino",
    faults: [{ say: "Cooling is required here and there is none", def: "local.sb.cooling", fix: "Have a cooling system installed." }],
  },
  {
    id: "fireplace", places: ["living"], trade: "heating", when: (p) => p.fireplace,
    ask: "Are the fireplace, flue and chimney whole and clear?",
    how: "Look inside with a flashlight. Look for cracks, gaps, missing bricks and signs of smoke in the room.",
    faults: [{ say: "Something is damaged, blocked or missing", def: "chimney.damaged", fix: "Stop using it today. Have a chimney contractor repair it." }],
  },

  // Kitchen
  {
    id: "stove", places: ["kitchen"], trade: "handyman",
    ask: "Do all the burners and the oven heat up?",
    how: "Try every burner and the oven. All knobs and parts should be there.",
    faults: [
      { say: "There is no stove or other main cooking appliance", def: "cook.missing", fix: "Install a cooking appliance, or confirm in writing that the tenant supplies it." },
      { retired: "reworded", say: "The stove or oven doesn't heat at all", def: "cook.no-heat", fix: "Repair or replace the appliance." },
      { key: "cook.no-heat@2", say: "No burner heats, or the oven doesn't", def: "cook.no-heat", fix: "Repair or replace the appliance." },
      { say: "One burner doesn't heat, but others do", def: "cook.burner", fix: "Replace the burner, element or igniter." },
      { say: "A broken or missing part makes it unsafe", def: "cook.unsafe-part", fix: "Stop using it. Replace the part or the appliance." },
      { say: "A microwave is the only way to cook, and it's damaged", def: "cook.microwave", fix: "Replace the microwave." },
    ],
  },
  {
    id: "fridge", places: ["kitchen"], trade: "handyman",
    ask: "Does the refrigerator keep food cold, with a good seal and shelves?",
    how: "Check the door gasket, shelves, drawers and handles.",
    source: "sandiego",
    faults: [
      { say: "There is no refrigerator", def: "fridge.missing", fix: "Supply one, or confirm in writing that the tenant supplies it." },
      { say: "It doesn't keep food cold", def: "fridge.out", fix: "Repair or replace it." },
      { say: "A broken part stops it working well", def: "fridge.part", fix: "Replace the seal, shelf, drawer or handle." },
    ],
  },
  {
    id: "kitchen-sink", places: ["kitchen"], trade: "plumber",
    ask: "Does the kitchen sink run hot and cold, drain and stay leak-free?",
    how: "Run both taps for a minute. Watch it drain. Look underneath.",
    faults: [
      { say: "There is no kitchen sink", def: "sink.missing", fix: "Install a sink." },
      { say: "Hot or cold water can't be turned on or off", def: "sink.no-hot-cold", fix: "Repair or replace the tap or valve." },
      { say: "It doesn't drain", def: "sink.not-draining", fix: "Clear the drain." },
      { say: "It can't be used because something is broken or missing", def: "sink.unusable", fix: "Repair or replace the sink or its parts." },
      { say: "It's loose, leaning or has gaps at the wall", def: "sink.loose", fix: "Refix the sink and seal it.", trade: "handyman" },
      { say: "A pipe or tap leaks", def: "water.plumbing", fix: "Repair the leak." },
      { say: "Water sprays outside the basin", def: "sink.splash", fix: "Adjust or replace the spout when you can." },
      { say: "A small part is broken, but the sink works", def: "sink.part-minor", fix: "Replace the part when you can.", trade: "handyman" },
    ],
  },
  {
    id: "storage", places: ["kitchen"], trade: "handyman",
    ask: "Are there sound cabinets and a counter for storing and making food?",
    how: "Open each door and drawer. There has to be a place to keep food and a place to prepare it. HUD counts broken cabinets, drawers or shelves once half or more are affected. For one broken door, tap Fine and add the repair to the home's list yourself.",
    source: ["condition", "workbook"],
    faults: [
      { say: "There is nowhere to store food", def: "storage.none", fix: "Install a cabinet, shelves or a pantry." },
      { retired: "reworded", say: "A cabinet, drawer or shelf is broken or missing", def: "storage.broken", fix: "Repair or replace it." },
      { key: "storage.broken@2", say: "Half or more of the cabinets, drawers or shelves are broken or missing", def: "storage.broken", fix: "Repair or replace them." },
      { say: "There is no counter or other place to prepare food", def: "prep.none", fix: "Install a counter or fixed work surface." },
      { say: "The counter is damaged so it can't be used well", def: "prep.damaged", fix: "Repair or replace the counter." },
    ],
  },
  {
    id: "stored-fuel", places: ["kitchen", "garage", "systems", "outside"], trade: "you",
    ask: "Are gas, paint and chemicals stored safely, away from heat?",
    how: "Keep anything that burns at least 3 feet from the furnace, heaters and water heater. We suggest the same for the stove. Don't keep gasoline or propane inside the home.",
    source: ["sandiego", "checklist"],
    faults: [{ say: "Something is stored unsafely or too close to heat", def: "flammable.near-heat", fix: "Move it at least 3 feet from heat, or out of the home, now." }],
  },

  // Bathroom
  {
    id: "toilet", places: ["bathroom"], trade: "plumber",
    ask: "Does the toilet flush, refill, shut off and sit firmly?",
    how: "Flush it. Rock it gently with your knee. Check the seat and lid.",
    faults: [
      { say: "The only toilet is missing", def: "toilet.only-missing", fix: "Install a toilet today.", when: (p) => p.bathrooms < 2 },
      { say: "The toilet is missing, and another one works", def: "toilet.other-missing", fix: "Install a toilet.", when: (p) => p.bathrooms >= 2 },
      { say: "The only toilet doesn't work", def: "toilet.only-broken", fix: "Repair or replace it now.", when: (p) => p.bathrooms < 2 },
      { say: "It doesn't work, and another one does", def: "toilet.other-broken", fix: "Repair or replace it.", when: (p) => p.bathrooms >= 2 },
      { say: "A broken part makes it hard to use safely", def: "toilet.part-limits", fix: "Replace the part." },
      { say: "It's loose at the floor", def: "toilet.loose", fix: "Reset the toilet with a new seal and bolts." },
      { say: "A small part is broken, but it works", def: "toilet.part-minor", fix: "Replace the part when you can.", trade: "handyman" },
    ],
  },
  {
    id: "bath", places: ["bathroom"], trade: "plumber",
    ask: "Does the tub or shower run, drain and have all its parts?",
    how: "Run hot and cold. Work the diverter. Watch it drain.",
    faults: [
      { say: "The only tub or shower doesn't work or drain", def: "bath.only-one-out", fix: "Repair it now.", when: (p) => p.bathrooms < 2 },
      { say: "It doesn't work or drain, and another one does", def: "bath.one-of-two-out", fix: "Repair it.", when: (p) => p.bathrooms >= 2 },
      { say: "A broken part makes it hard to wash", def: "bath.part-limits", fix: "Replace the part." },
      { say: "A small part is broken, but you can still wash", def: "bath.part-minor", fix: "Replace the part when you can.", trade: "handyman" },
    ],
  },
  {
    id: "bath-private", places: ["bathroom"], trade: "handyman",
    ask: "Can someone use this bathroom in private?",
    how: "It needs a door that closes, and nothing that lets people see in.",
    faults: [
      { say: "The toilet can't be used in private", def: "toilet.not-private", fix: "Fit or repair the bathroom door." },
      { say: "The tub or shower can't be used in private", def: "bath.not-private", fix: "Fit or repair the bathroom door." },
    ],
  },
  {
    id: "bath-sink", places: ["bathroom"], trade: "plumber",
    ask: "Does the bathroom sink run hot and cold, drain and stay leak-free?",
    how: "Run both taps for a minute. Look underneath with a flashlight.",
    faults: [
      { say: "Hot or cold water can't be turned on or off", def: "sink.no-hot-cold", fix: "Repair or replace the tap or valve." },
      { say: "It doesn't drain", def: "sink.not-draining", fix: "Clear the drain." },
      { say: "It can't be used because something is broken or missing", def: "sink.unusable", fix: "Repair or replace the sink or its parts." },
      { say: "It's loose, leaning or has gaps at the wall", def: "sink.loose", fix: "Refix the sink and seal it.", trade: "handyman" },
      { say: "A pipe or tap leaks", def: "water.plumbing", fix: "Repair the leak." },
      { say: "Water sprays outside the basin", def: "sink.splash", fix: "Adjust or replace the spout when you can." },
      { say: "A small part is broken, but the sink works", def: "sink.part-minor", fix: "Replace the part when you can.", trade: "handyman" },
    ],
  },
  {
    id: "drains", places: ["bathroom", "laundry", "systems", "shared", "outside"], trade: "plumber",
    ask: "Do the floor and other drains run clear?",
    how: "Pour a jug of water down each floor drain. No drain? Tap Not here.",
    faults: [{ say: "A drain is fully blocked", def: "drain.blocked", fix: "Clear the drain." }],
  },
  {
    id: "bath-vent", places: ["bathroom"], trade: "handyman",
    ask: "Is there a working fan, or a window that opens?",
    how: "Switch the fan on and hold a sheet of tissue to it. It should stick.",
    faults: [
      { say: "There is no fan, window or other way to clear damp air", def: "vent.none", fix: "Fit an exhaust fan, or make the window open." },
      { say: "The fan doesn't respond to its switch", def: "vent.switch", fix: "Repair or replace the fan or switch.", trade: "electrician" },
      { say: "Air barely moves", def: "vent.restricted", fix: "Clean the fan and clear its duct." },
      { say: "A fan part or cover is damaged or missing", def: "vent.part", fix: "Replace the part." },
    ],
  },
  {
    id: "grab-bar", places: ["bathroom"], trade: "handyman",
    ask: "If there is a grab bar, is it solid when you pull it?",
    how: "Pull hard. It must not move. No grab bar? Tap Not here.",
    faults: [{ say: "It moves", def: "grabbar.loose", fix: "Anchor the bar to the framing." }],
  },
  {
    id: "call-aid", places: ["bathroom", "bedroom"], trade: "electrician", when: (p) => p.callForAid,
    ask: "Does the call-for-help cord work and hang within 6 inches of the floor?",
    how: "Pull it and see that it signals. It must not be tied up or behind furniture. A system with only a button needs no cord.",
    source: "workbook",
    faults: [
      { retired: "misfiled", say: "It's blocked, tied up or too high", def: "callaid.blocked", fix: "Free the cord so it hangs to within 6 inches of the floor.", trade: "you" },
      { key: "callaid.blocked@2", say: "Something blocks it, or the cord ends more than 6 inches above the floor", def: "callaid.blocked", fix: "Clear the way to it, or lengthen the cord so it ends within 6 inches of the floor.", trade: "you" },
      { retired: "reworded", say: "It doesn't signal", def: "callaid.fails", fix: "Have the system repaired today." },
      { key: "callaid.fails@2", say: "It doesn't signal, or the cord is missing or tied up", def: "callaid.fails", fix: "Untie or replace the cord, then test it. If it still doesn't signal, have the system repaired today." },
    ],
  },
  {
    id: "kitchen-vent", places: ["kitchen"], trade: "handyman",
    ask: "If there is a range hood or kitchen fan, does it run, with a clean filter?",
    how: "Switch it on. Take the filter out and look. No fan? Tap Not here.",
    source: "sandiego",
    faults: [
      { say: "It doesn't respond to its switch", def: "vent.switch", fix: "Repair or replace the fan or switch.", trade: "electrician" },
      { say: "Air barely moves, or the filter is clogged", def: "vent.restricted", fix: "Clean or replace the filter and clear the duct." },
      { say: "A part or filter is damaged or missing", def: "vent.part", fix: "Replace the part or filter." },
    ],
  },

  // Stairs and falls
  {
    id: "stairs", places: ["hall", "systems", "shared", "outside"], trade: "contractor",
    ask: "Are the stairs solid, with no missing or broken steps?",
    how: "Walk up and down. Look at the boards that carry the steps. No stairs? Tap Not here.",
    faults: [
      { say: "A step is missing or damaged", def: "stairs.tread", fix: "Replace the step.", trade: "handyman" },
      { say: "The board that carries the steps is damaged", def: "stairs.stringer", fix: "Have the stair frame repaired." },
      { say: "Outside steps are uneven, sinking or loose", def: "stairs.failing", fix: "Repair or rebuild the steps.", when: (_p, pl) => pl.kind === "outside" },
    ],
  },
  {
    id: "handrail", places: ["hall", "systems", "shared", "outside"], trade: "handyman",
    ask: "Is there a firm handrail on every run of 4 or more steps?",
    how: "Grip it and pull. San Diego's guide asks for a rail you can close your hand around, 28 to 42 inches high, from the first step to the last.",
    source: "sandiego",
    faults: [
      { say: "A rail was there and is gone", def: "handrail.missing", fix: "Put the handrail back." },
      { say: "It's loose", def: "handrail.loose", fix: "Fasten the handrail to the framing." },
      { say: "It can't be gripped or is damaged", def: "handrail.failing", fix: "Replace it with a rail a hand can close around." },
      { say: "There has never been one", def: "handrail.never-installed", fix: "Fit a handrail. HUD lists this as a note, but it prevents falls.", when: (_p, pl) => pl.area !== "unit" },
    ],
  },
  {
    id: "guardrail", places: ["hall", "living", "systems", "shared", "outside"], trade: "contractor",
    ask: "Is there a firm guardrail wherever a drop is 30 inches or more?",
    how: "Check balconies, porches, decks, stair openings, lofts and basement stairs. Measure the drop straight down. Push on the rail. No drop that high? Tap Not here.",
    source: "condition",
    faults: [
      { say: "There is no guardrail at a drop of 30 inches or more", def: "guardrail.missing", fix: "Block the area off today, then build a guardrail." },
      { say: "The guardrail is loose, broken or has gaps", def: "guardrail.failing", fix: "Block the area off today, then repair the rail." },
    ],
    photo: "Hold a tape measure in the picture if you can.",
  },

  // Laundry
  {
    id: "dryer", places: ["laundry"], trade: "handyman", when: (p) => p.dryer !== "none",
    ask: "Is the dryer vented to the outside through clean metal duct?",
    how: "Pull the dryer out a little. White plastic flex duct is not allowed. We suggest metal. The duct should be joined at both ends, not crushed, and clear of lint.",
    source: ["sandiego", "checklist"],
    faults: [
      { say: "The duct is off or missing", def: "dryer.electric-duct-off", fix: "Stop using the dryer. Fit metal duct at both ends today.", when: (p) => p.dryer === "electric" },
      { say: "The duct is off or missing", def: "dryer.gas-duct-off", fix: "Stop using the dryer. Turn off its gas. Fit metal duct at both ends today.", when: (p) => p.dryer === "gas" },
      { say: "The duct is plastic or another wrong material", def: "dryer.bad-duct", fix: "Replace it with metal dryer duct today." },
      { say: "Air is blocked by lint, a crush or a kink", def: "dryer.electric-restricted", fix: "Clean and straighten the duct today.", when: (p) => p.dryer === "electric" },
      { say: "Air is blocked by lint, a crush or a kink", def: "dryer.gas-restricted", fix: "Stop using the dryer. Clean and straighten the duct today.", when: (p) => p.dryer === "gas" },
    ],
  },
  {
    id: "laundry-water", places: ["laundry"], trade: "plumber",
    ask: "Are the washer hoses, taps and drain dry and leak-free?",
    how: "Look behind the washer while it fills.",
    faults: [{ say: "Something leaks", def: "water.plumbing", fix: "Replace the hose or repair the leak." }],
  },

  // Panel, water heater, furnace
  {
    id: "panel", places: ["systems"], trade: "electrician",
    ask: "Can you get to the electrical panel, and is everything in it covered and clean?",
    how: "Nothing should stand in front of it. Open the door only. Look for open slots, scorch marks, rust and paint. Don't take the inner cover off.",
    faults: [
      { say: "Something blocks the panel", def: "panel.blocked", fix: "Clear the space in front of the panel.", trade: "you" },
      { say: "A breaker or fuse is damaged", def: "panel.breaker-damaged", fix: "Have an electrician replace it today." },
      { say: "There's rust, paint or dirt on the breakers", def: "panel.contaminated", fix: "Have an electrician clean or replace the parts." },
      { say: "An open slot or missing cover shows wires", def: "elec.exposed", fix: "Keep people away. Have an electrician close it today." },
      { say: "The Test button on an AFCI breaker doesn't work", def: "gfci.afci-button", fix: "Have the breaker replaced." },
      { say: "The Test button on a GFCI breaker doesn't work", def: "gfci.test-button", fix: "Have the breaker replaced." },
    ],
  },
  {
    id: "water-heater", places: ["systems"], trade: "plumber", when: (p) => p.waterHeater !== "out-of-reach",
    ask: "Is the water heater's safety pipe in place, dry and pointing down?",
    how: "Find the valve near the top with a lever. Its pipe should run down and stop 2 to 6 inches above the floor or pan. It must not leak, slope up or have a cap on it.",
    faults: [
      { say: "The valve leaks, or its pipe is capped, damaged, slopes up or is the wrong material", def: "heater.relief", fix: "Have the valve or pipe replaced. Never cap it." },
      { say: "The pipe is missing, or ends too high or too low", def: "heater.discharge", fix: "Fit a pipe that ends 2 to 6 inches above the floor or pan." },
      { say: "It isn't held by two earthquake straps", def: "local.sb.straps", fix: "Fit two rated straps around the tank.", trade: "handyman" },
    ],
    photo: "Show the valve and the end of the pipe in one picture.",
  },
  {
    id: "hot-water", places: ["kitchen"], trade: "plumber",
    ask: "Does hot water come out hot?",
    how: "Run the hot tap for two minutes.",
    faults: [
      { say: "There's no hot water", def: "heater.no-hot", fix: "Have the water heater repaired now." },
    ],
  },
  {
    id: "water-heater-gas", places: ["systems"], trade: "plumber", when: (p) => p.waterHeater === "gas",
    ask: "Is the water heater's flue joined and clear, with a gas shutoff beside it?",
    how: "The flue is the metal pipe on top. It should line up, slope up and have no gaps or tape. Look for a valve on the gas line.",
    source: ["sandiego", "checklist"],
    faults: [
      { say: "The flue is blocked, crooked or missing", def: "heater.flue", fix: "Turn the heater off. Call a plumber today. Open the windows." },
      { say: "The gas shutoff is damaged or missing", def: "heater.shutoff", fix: "Have a shutoff valve fitted today." },
    ],
  },
  {
    id: "furnace", places: ["systems"], trade: "heating", when: (p) => p.fuelBurning,
    ask: "Is the furnace or boiler closed up, with its vent pipe joined and clear?",
    how: "Covers should be on. The vent pipe should be whole, joined and lead outside.",
    faults: [
      { say: "The burner cover or gas shutoff is missing", def: "heat.chamber", fix: "Turn it off. Call a heating contractor today." },
      { say: "The vent pipe is loose, blocked, damaged or missing", def: "heat.flue", fix: "Turn it off. Call a heating contractor today. Open the windows." },
    ],
  },
  {
    id: "gas-smell", places: ["systems", "kitchen", "shared", "outside"], trade: "plumber", when: fuel,
    ask: "Is the air free of any gas, propane or oil smell?",
    how: "If you smell gas, get everyone out, then call the gas company or 911 from outside. Do that before you tap anything here.",
    faults: [{ say: "I smell gas, or there's an oil leak", def: "gas.leak", fix: "Leave now and call the gas company or 911 from outside. Then have the leak repaired." }],
  },
  {
    id: "sewer", places: ["systems", "shared", "outside"], trade: "plumber",
    ask: "Are the sewer pipes and cleanout caps sound, with no smell or backup?",
    how: "A cleanout is a capped pipe in the basement or yard. Look for missing or mower-damaged caps.",
    faults: [
      { say: "Sewage is backed up", def: "sewage.blocked", fix: "Call a plumber now. Keep people away from it." },
      { say: "A sewer pipe leaks", def: "sewage.leak", fix: "Call a plumber now. Keep people away from it." },
      { say: "A cleanout cap is off or missing", def: "sewage.cap-missing", fix: "Fit a new cap.", trade: "handyman" },
      { say: "A cleanout cap or pipe top is damaged", def: "sewage.cap-damaged", fix: "Replace the cap or pipe top." },
    ],
  },
  {
    id: "structure", places: ["systems", "outside"], trade: "contractor",
    ask: "Is the building straight and solid, with no sign that part of it may give way?",
    how: "Look for leaning walls, sagging beams, wide cracks and posts that have moved.",
    faults: [{ say: "Part of the building may give way", def: "structure.failing", fix: "Keep people out of that area. Call an engineer or contractor today." }],
  },
  {
    id: "foundation-in", places: ["systems"], trade: "contractor", when: (p) => p.basement,
    ask: "Are the basement walls, floor and posts dry and solid?",
    how: "Look for cracks, crumbling concrete, rusty bars, water and damaged posts or beams.",
    faults: [
      { say: "Cracks", def: "foundation.cracked", fix: "Have the crack looked at and sealed." },
      { say: "Concrete is flaking, or metal bars show", def: "foundation.spalling", fix: "Have the concrete repaired." },
      { say: "Water is getting in", def: "foundation.water", fix: "Find where it enters and stop it. Dry the area." },
      { say: "A post, column or beam is damaged", def: "foundation.support", fix: "Have the support repaired." },
    ],
  },

  // Garage
  {
    id: "garage-door", places: ["garage"], trade: "handyman",
    ask: "Does the garage door open, stay up, close and have no holes?",
    how: "Try it by hand and with the opener, if there is one.",
    faults: [
      { say: "It won't open, close or stay put", def: "garage.wont-work", fix: "Repair the springs, track or opener." },
      { say: "It has a hole", def: "garage.hole", fix: "Patch or replace the panel." },
    ],
  },

  // Fire equipment
  {
    id: "extinguisher", places: ["kitchen", "shared"], trade: "fire", when: (p) => p.extinguisher,
    ask: "Is each fire extinguisher you supply charged, tagged and in place?",
    how: "The needle should be in the green. The service tag should be readable and in date. Extinguishers the tenant bought are not inspected.",
    source: ["checklist", "standards"],
    faults: [
      { say: "The needle is outside the green", def: "extinguisher.charge", fix: "Replace or recharge it today." },
      { say: "The tag is missing, unreadable or out of date", def: "extinguisher.tag", fix: "Have it serviced and tagged, or replace it, today." },
      { say: "It's damaged or gone", def: "extinguisher.missing", fix: "Replace it today." },
    ],
  },
  {
    id: "sprinklers", places: ["living", "kitchen", "bedroom", "hall", "shared"], trade: "fire", when: (p) => p.sprinklers,
    ask: "Are the sprinkler heads clean, whole and clear for 18 inches around?",
    how: "Nothing stored or hung within 18 inches. No paint, rust or missing rings. Small flecks of paint are not counted.",
    source: ["checklist", "standards"],
    faults: [
      { say: "Something is within 18 inches of a head", def: "sprinkler.blocked", fix: "Move it now.", trade: "you" },
      { say: "A part is damaged or missing", def: "sprinkler.damaged", fix: "Call a sprinkler contractor today." },
      { say: "A head is rusted", def: "sprinkler.corroded", fix: "Have the head replaced today." },
      { say: "A head is coated in paint or dirt", def: "sprinkler.painted", fix: "Have the head replaced today. Don't clean it yourself." },
      { say: "A head drips", def: "water.sprinkler", fix: "Call a sprinkler contractor." },
    ],
  },

  // Shared areas of a building with more than one home
  {
    id: "exit-lights", places: ["shared"], trade: "electrician", when: multi,
    ask: "Are the exit signs lit, and do the emergency lights work on battery?",
    how: "Hold the Test button for 30 seconds. No signs or emergency lights? Tap Not here.",
    source: "sandiego",
    faults: [
      { say: "An exit sign is damaged, missing, hidden or dark", def: "exit.sign", fix: "Repair or replace the sign today." },
      { say: "An emergency light doesn't come on", def: "light.auxiliary", fix: "Replace the battery, lamp or unit." },
    ],
  },
  {
    id: "shared-heat", places: ["shared"], trade: "heating", when: multi,
    ask: "Is the heating for the shared areas working?",
    how: "If there is fixed heating here, turn it up and feel for warmth. None? Tap Not here.",
    faults: [
      { say: "It doesn't work", def: "heat.shared-winter-out", fix: "Have the heating repaired.", when: (_p, _pl, d) => heatSeason(d) },
      { say: "It doesn't work", def: "heat.summer-out", fix: "Have the heating repaired before October.", when: (_p, _pl, d) => !heatSeason(d) },
    ],
  },
  {
    id: "elevator", places: ["shared"], trade: "elevator", when: (p) => p.elevator,
    ask: "Does the elevator run, stop level, and open and close safely?",
    how: "Ride it. Step out and look at the floor line. Put your hand in the closing door: it should open again.",
    faults: [
      { say: "It doesn't run", def: "elevator.out", fix: "Call the elevator company." },
      { say: "The doors don't fully open or close", def: "elevator.door", fix: "Call the elevator company." },
      { say: "It doesn't stop level with the floor", def: "elevator.level", fix: "Call the elevator company." },
      { say: "The door doesn't reopen when something is in the way", def: "elevator.edge", fix: "Take it out of use and call the elevator company." },
    ],
  },
  {
    id: "chute", places: ["shared"], trade: "handyman", when: (p) => p.trashChute,
    ask: "Is the trash chute clear, with a door that closes and latches by itself?",
    how: "Open the door and let go. Look down with a flashlight.",
    faults: [
      { say: "The door doesn't open, or doesn't close and latch itself", def: "chute.door", fix: "Repair the door closer or latch." },
      { say: "The chute is clogged", def: "chute.clogged", fix: "Clear the chute." },
    ],
  },
  {
    id: "litter", places: ["shared", "outside"], trade: "you",
    ask: "Is the area free of piled-up trash and litter?",
    how: "Look around the bins, stairwells, yard and parking.",
    faults: [{ say: "Trash has built up where it shouldn't", def: "litter.piled", fix: "Clear it and keep a regular pickup." }],
  },

  // Outside
  {
    id: "walkways", places: ["outside"], trade: "contractor",
    ask: "Are the paths, ramps and driveway clear, level and usable?",
    how: "Walk from the street to the door. San Diego's guide uses three quarters of an inch as the trip point.",
    source: "sandiego",
    faults: [
      { say: "A path or ramp is blocked", def: "walk.blocked", fix: "Clear it.", trade: "you" },
      { say: "A path or ramp is broken up or can't be used well", def: "walk.failing", fix: "Repair the surface." },
      { say: "There's an edge or gap to trip on", def: "trip.hazard", fix: "Grind, fill or replace the raised part.", trade: "handyman" },
      { say: "Cars can't get through the road or driveway", def: "road.blocked", fix: "Clear or repair the way in." },
      { say: "The road or driveway has a pothole 4 inches deep and 1 square foot or more", def: "road.pothole", fix: "Fill the pothole." },
    ],
  },
  {
    id: "parking", places: ["outside"], trade: "contractor", when: (p) => p.parkingLot,
    ask: "Is the parking lot free of deep potholes and standing water?",
    how: "A pothole counts at 4 inches deep and 1 square foot or more.",
    faults: [
      { say: "A pothole that size or bigger", def: "parking.pothole", fix: "Fill the pothole." },
      { say: "Water stands in the lot", def: "parking.ponding", fix: "Have the drainage or surface corrected." },
    ],
  },
  {
    id: "outside-power", places: ["outside"], trade: "electrician",
    ask: "Are the outside lights and outlets working, covered and firmly attached?",
    how: "Switch on each light. Lift each outlet cover. Look for gaps wider than half an inch, and for bare wires at the meter and at old fixtures.",
    source: "workbook",
    faults: [
      { say: "A light is out, damaged, missing or loose", def: "light.exterior", fix: "Repair or replace the light." },
      { retired: "misfiled", say: "An outlet, switch or cover is damaged", def: "elec.damaged", fix: "Replace the damaged part today." },
      { key: "elec.damaged@2", say: "An outlet or switch is broken or burned", def: "elec.damaged", fix: "Stop using it. Have an electrician replace the outlet or switch." },
      { retired: "reworded", say: "Bare wire or metal can be touched", def: "elec.exposed", fix: "Keep people away. Turn that circuit off and have an electrician close it up." },
      { key: "elec.exposed@2", say: "A cover is missing, a gap is wider than half an inch, or a wire shows", def: "elec.exposed", fix: "Keep people away and turn that circuit off. Fit a new cover made for outdoors. If a wire is bare or loose, have an electrician do it." },
      { say: "An outlet is dead", def: "elec.dead", fix: "Press the GFCI reset first. If it is still dead, call an electrician." },
      { say: "A tester shows bad wiring or no ground", def: "elec.miswired", fix: "Have an electrician correct the wiring or grounding." },
    ],
  },
  {
    id: "outside-walls", places: ["outside"], trade: "contractor",
    ask: "Are the outside walls and doors whole and weathertight?",
    how: "Look for missing siding, rot, holes and damaged side or storm doors.",
    faults: [
      { say: "A piece of siding 1 square foot or more is missing", def: "wallout.missing-cover", fix: "Replace the missing siding." },
      { say: "A wall is rotted, loose or lets weather in", def: "wallout.failing", fix: "Repair the wall." },
      { say: "An outside door has a broken or missing part", def: "door.exterior-part", fix: "Repair the door.", trade: "handyman" },
      { say: "Broken glass or sharp metal could cut someone", def: "sharp.edge", fix: "Clear or cover it today.", trade: "handyman" },
      { say: "Broken glass where someone could be hurt", def: "local.so.glass", fix: "Clear the glass and make it safe today.", trade: "handyman" },
    ],
  },
  {
    id: "outside-paint-lead", places: ["outside"], trade: "lead", when: leadApplies,
    ask: "Is the outside paint in good shape, with no peeling or chipping?",
    how: (p) => `${leadWhy(p)} Check window frames, porches, railings and trim. Don't scrape or sand it.`,
    source: leadSources,
    faults: [
      { say: "Damaged paint, 20 square feet or less, and no more than a tenth of any small part such as trim", def: "lead.outside-small", fix: "Have the paint stabilized by someone trained in lead-safe work." },
      { say: "Damaged paint, more than that", def: "lead.outside-large", fix: "Use a lead-certified firm, and get the clearance test your housing authority asks for." },
    ],
  },
  {
    id: "outside-paint", places: ["outside"], trade: "handyman", when: (p) => !leadApplies(p),
    ask: "Is there less than 10 square feet of peeling paint outside?",
    how: "Ten square feet is about the size of half a door.",
    faults: [{ say: "10 square feet or more is peeling", def: "wallout.peeling", fix: "Scrape and repaint. If the home was built before 1978, use someone trained in lead-safe work." }],
  },
  {
    id: "roof", places: ["outside"], trade: "contractor",
    ask: "From the ground, do the roof and gutters look whole and clear?",
    how: "Don't climb. Look for missing shingles, holes, sagging, loose gutters and water that runs down the wall.",
    faults: [
      { say: "There's a hole in the roof or eaves", def: "roof.hole", fix: "Have the hole repaired." },
      { say: "Shingles or roofing are damaged", def: "roof.damaged", fix: "Repair the roofing." },
      { say: "Bare wood shows under the roofing", def: "roof.exposed", fix: "Have the roofing replaced there." },
      { say: "Water stands on the roof", def: "roof.ponding", fix: "Clear the drains and have low spots corrected." },
      { say: "A gutter or downspout is blocked", def: "roof.drain", fix: "Clear the gutter or downspout.", trade: "handyman" },
      { say: "A gutter part is loose, damaged or missing", def: "roof.gutter", fix: "Refix or replace the gutter part.", trade: "handyman" },
    ],
  },
  {
    id: "chimney-out", places: ["outside"], trade: "contractor", when: (p) => p.fireplace,
    ask: "From the ground, is the chimney straight and whole?",
    how: "Look for leaning, missing bricks and big cracks.",
    faults: [
      { say: "It's leaning or coming apart", def: "chimney.structural", fix: "Keep people away from below it. Call a chimney contractor today." },
      { say: "It's damaged so smoke may not get out", def: "chimney.damaged", fix: "Stop using the fireplace today. Have it repaired." },
    ],
  },
  {
    id: "vents-out", places: ["outside"], trade: "handyman", when: (p) => p.dryer !== "none",
    ask: "Is the dryer vent outside clear, with its flap in place?",
    how: "Run the dryer and feel for air. Lint is a fire risk.",
    faults: [
      { say: "It's blocked", def: "dryer.electric-restricted", fix: "Clear the vent today.", when: (p) => p.dryer === "electric" },
      { say: "It's blocked", def: "dryer.gas-restricted", fix: "Stop using the dryer. Clear the vent today.", when: (p) => p.dryer === "gas" },
      { say: "The cover or flap is missing", def: "dryer.cap", fix: "Fit a new vent cover when you can." },
    ],
  },
  {
    id: "foundation-out", places: ["outside"], trade: "contractor",
    ask: "Does the foundation look sound from outside?",
    how: "Walk around the building. Look for cracks, crumbling, damaged posts and missing vent covers.",
    faults: [
      { say: "Cracks", def: "foundation.cracked", fix: "Have the crack looked at and sealed." },
      { say: "Concrete is flaking, or metal bars show", def: "foundation.spalling", fix: "Have the concrete repaired." },
      { say: "A post, column or beam is damaged", def: "foundation.support", fix: "Have the support repaired." },
      { say: "A vent cover is missing or damaged", def: "foundation.vent", fix: "Fit a new vent cover.", trade: "handyman" },
    ],
  },
  {
    id: "yard-water", places: ["outside"], trade: "contractor",
    ask: "Does rain drain away, with grates in place and no washed-out ground?",
    how: "Look for standing water, gullies and missing drain grates.",
    faults: [
      { say: "A drain grate is loose or missing", def: "site.grate", fix: "Refit or replace the grate.", trade: "handyman" },
      { say: "Rain can't get into the drains", def: "site.runoff", fix: "Clear the drains when you can." },
      { say: "Ground is washing away", def: "site.erosion", fix: "Regrade or plant the area when you can." },
      { say: "An outside pipe or tap leaks", def: "water.plumbing", fix: "Repair the leak when you can.", trade: "plumber" },
    ],
  },
  {
    id: "outside-rats", places: ["outside"], trade: "pest",
    ask: "Is the yard free of rat holes and droppings?",
    how: "Check along the foundation, by the bins and under decks.",
    faults: [{ say: "There are signs of rats", def: "pests.rats", fix: "Start a pest control plan and keep the paperwork." }],
  },
  {
    id: "fence", places: ["outside"], trade: "handyman", when: (p) => p.fence,
    ask: "Is the fence whole and upright, with gates that open, close and latch?",
    how: "Push on it. Try each gate.",
    faults: [
      { say: "Part of the fence is missing", def: "fence.missing", fix: "Replace the missing part." },
      { say: "A gate doesn't open, close, latch or lock", def: "fence.gate", fix: "Repair the gate." },
      { say: "The fence is leaning or falling", def: "fence.collapse", fix: "Reset or replace the posts." },
    ],
  },
  {
    id: "retaining", places: ["outside"], trade: "contractor", when: (p) => p.retainingWall,
    ask: "Is the retaining wall upright?",
    how: "Look along it from one end.",
    faults: [
      { say: "It leans away from the soil", def: "retaining.leaning", fix: "Have a contractor look at it." },
      { say: "Part of it has collapsed", def: "retaining.collapsed", fix: "Keep people away. Have it rebuilt." },
    ],
  },
  {
    id: "fire-escape", places: ["outside"], trade: "contractor", when: (p) => p.fireEscape,
    ask: "Is the fire escape whole and easy to reach?",
    how: "Look for rust, loose steps and missing parts. The way onto it must be clear.",
    faults: [{ say: "A part is damaged or missing", def: "fireescape.damaged", fix: "Have it repaired today. Tell the tenants which way out to use." }],
  },
  {
    id: "fire-escape-reach", places: ["bedroom", "living", "hall"], trade: "you", when: (p) => p.fireEscape,
    ask: "If the fire escape is reached from here, is the way to it clear?",
    how: "Nothing should block the window or door that leads to it. Not reached from here? Tap Not here.",
    faults: [{ say: "The way to it is blocked", def: "egress.fire-escape", fix: "Clear it now." }],
  },
  {
    id: "co-other-floor", places: ["living"], trade: "handyman", when: (p) => fuel(p) && p.levels > 1,
    ask: "Is there also a carbon monoxide alarm on each floor without bedrooms?",
    how: "San Bernardino County checks this. It is good practice everywhere.",
    source: "sanbernardino",
    faults: [{ say: "One is missing or doesn't work", def: "local.sb.co-level", fix: "Fit a carbon monoxide alarm on that floor." }],
  },
];
