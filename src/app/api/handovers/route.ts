import { handOver } from "@/product/homes";
import { HandoverIn } from "@/product/types";
import { api } from "@/server/api";
import { makeShare } from "@/server/share";

export const POST = api(async ({ ws, body }) => {
  const row = handOver(ws, await body(HandoverIn));
  return { id: row.id, link: makeShare(ws, "handover", row.id) };
});
