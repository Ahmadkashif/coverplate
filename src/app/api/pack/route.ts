import { pack } from "@/product/homes";
import { api } from "@/server/api";

/** Everything a phone needs to walk a home with no signal. */
export const GET = api(({ ws }) => pack(ws));
