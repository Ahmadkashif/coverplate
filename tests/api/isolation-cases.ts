import type { Person } from "./helpers";
import { upload } from "./helpers";
import { addHome, day, home, jpg, letter, rows, walked } from "./made";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
const secret = (p: Person) => walked(p, "SECRET-A");
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", jpg))).file.id}` },
  "/api/homes/[id]": { make: async (p) => `/api/homes/${await addHome(p, { name: "SECRET-A" })}`, change: home({ name: "stolen" }) },
  "/api/homes/[id]/repairs": { make: async (p) => `/api/homes/${(await rows(p, "home"))[0]!.id}/repairs`, change: { title: "stolen", trade: "you", severity: "low" } },
  "/api/homes/[id]/letters": { make: async (p) => `/api/homes/${(await rows(p, "home"))[0]!.id}/letters`, change: letter() },
  "/api/letters/[id]": { make: async (p) => `/api/letters/${(await p.ok("POST", `/api/homes/${(await rows(p, "home"))[0]!.id}/letters`, letter())).letter.id}`, change: { closed: true } },
  "/api/walks/[id]": { make: async (p) => { await p.ok("DELETE", `/api/homes/${(await rows(p, "home"))[0]!.id}`); return `/api/walks/${(await secret(p)).walkId}`; }, change: { homeId: "some-home-id", walkedOn: day, answers: [], finished: true } },
  "/api/walks/[id]/photos": { make: async (p) => `/api/walks/${(await rows(p, "walk"))[0]!.id}/photos` },
  "/api/walks/[id]/report": { make: async (p) => `/api/walks/${(await rows(p, "walk"))[0]!.id}/report` },
  "/api/photos/[id]": { make: async (p) => `/api/photos/${(await rows(p, "photo"))[0]!.id}` },
  "/api/repairs/[id]": { make: async (p) => `/api/repairs/${(await rows(p, "repair"))[0]!.id}`, change: { done: true } },
  "/api/repairs/[id]/photos": { make: async (p) => `/api/repairs/${(await rows(p, "repair"))[0]!.id}/photos` },
  "/api/handovers/[id]": { make: async (p) => `/api/handovers/${(await p.ok("POST", "/api/handovers", { name: "SECRET-A", repairIds: [(await rows(p, "repair"))[0]!.id] })).id}` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/contact", "/api/billing/webhook", "/api/shared/[token]", "/api/shared/[token]/photos", "/api/shared/[token]/photos/[photo]"];
