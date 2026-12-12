import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { PHOTOS, type Photo } from "./photos";

/** Use the local copy from `npm run photos` when it exists, otherwise the CDN URL. */
export function photo(key: Photo["key"]): Photo & { url: string } {
  const p = PHOTOS[key];
  const local = path.join(process.cwd(), "public", p.local);
  return { ...p, url: existsSync(local) ? p.local : p.src };
}
