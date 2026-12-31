import { removeLetter } from "@/product/homes";
import { type HomeRow, LetterChange, type LetterRow } from "@/product/types";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<LetterRow>("letter", params.id, "That letter");
  const c = await body(LetterChange);
  const next = ws.data.update<LetterRow>("letter", old.id, {
    ...(c.notifiedAt && { notified_at: new Date(c.notifiedAt).toISOString() }), ...(c.extendedTo !== undefined && { extended_to: c.extendedTo }), ...(c.closed !== undefined && { closed_at: c.closed ? new Date().toISOString() : null }),
  });
  const short = (l: LetterRow) => ({ notified: l.notified_at, extendedTo: l.extended_to, closed: l.closed_at });
  ws.record("letter.changed", ws.data.get<HomeRow>("home", old.home_id).name, short(old), short(next));
  return { ok: true };
});
export const DELETE = api(({ ws, params }) => removeLetter(ws, params.id));
