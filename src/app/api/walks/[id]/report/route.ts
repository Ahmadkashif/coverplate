import { reportPdf } from "@/product/report";
import type { HomeRow, WalkRow } from "@/product/types";
import { api, download } from "@/server/api";

export const GET = api(async ({ ws, params }) => {
  const walk = ws.data.get<WalkRow>("walk", params.id, "That walk");
  const home = ws.data.get<HomeRow>("home", walk.home_id);
  return download(await reportPdf(ws, home, walk), `${home.name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60)}-walk-${walk.walked_on}.pdf`, "application/pdf");
});
