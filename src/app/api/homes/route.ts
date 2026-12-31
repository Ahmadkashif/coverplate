import { addHome } from "@/product/homes";
import { HomeIn, type HomeRow } from "@/product/types";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ homes: ws.data.list<HomeRow>("home", { order: "name" }).map((h) => ({ id: h.id, name: h.name, address: h.address, archived: !!h.archived_at })) }));
export const POST = api(async ({ ws, body }) => ({ home: { id: addHome(ws, await body(HomeIn)).id } }));
