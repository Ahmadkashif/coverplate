import { addLetter } from "@/product/homes";
import { type HomeRow, LetterIn } from "@/product/types";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => {
  const home = ws.data.get<HomeRow>("home", params.id, "That home");
  return { letter: { id: addLetter(ws, home, await body(LetterIn)).id } };
});
