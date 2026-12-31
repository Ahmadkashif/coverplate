import { jobPhotos, photoFile } from "@/product/homes";
import { helperRoute } from "@/product/helper";
import { download } from "@/server/api";
import { notFound } from "@/server/errors";

export const GET = helperRoute(({ place, jobs, params }) => {
  if (!jobPhotos(jobs).has(params.photo)) throw notFound("That photo");
  const f = photoFile(place, params.photo);
  return download(new Uint8Array(f.data), f.name, f.type, { inline: true });
});
