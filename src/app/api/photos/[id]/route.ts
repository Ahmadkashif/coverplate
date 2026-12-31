import { photoFile, takePhotoOff } from "@/product/homes";
import { api, download } from "@/server/api";

export const GET = api(({ ws, params }) => { const f = photoFile(ws, params.id); return download(new Uint8Array(f.data), f.name, f.type, { inline: true }); });
export const DELETE = api(({ ws, params }) => takePhotoOff(ws, params.id));
