import type { HandoverRow } from "@/product/types";
import { api } from "@/server/api";
import { stopShare } from "@/server/share";

/** Takes the list back. The repairs stay, and the link stops. */
export const DELETE = api(({ ws, params }) => {
  ws.data.get<HandoverRow>("handover", params.id, "That list");
  stopShare(ws, "handover", params.id);
  ws.record("repairs.taken.back", ws.data.remove<HandoverRow>("handover", params.id).name);
});
