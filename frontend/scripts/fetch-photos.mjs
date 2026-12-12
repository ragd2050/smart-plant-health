// Downloads the site's basil photos from Unsplash into public/photos/ so the
// website works without an internet connection. Run once:  npm run photos
// Photos are free to use under the Unsplash License (https://unsplash.com/license).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CDN = "https://images.unsplash.com/photo-";
const PHOTOS = [
  ["basil-hero.jpg", `${CDN}1630081015294-05e6a3044eeb?w=1100&h=1300&fit=crop&crop=entropy&q=74&fm=jpg`, "No Revisions"],
  ["basil-closeup.jpg", `${CDN}1649531372108-590b04452659?w=1000&h=1000&fit=crop&q=72&fm=jpg`, "Tricia Timney"],
  ["basil-texture.jpg", `${CDN}1759543389140-38f442085f6a?w=1400&h=700&fit=crop&q=68&fm=jpg`, "Alex He"],
];

const dir = path.join(root, "public", "photos");
await mkdir(dir, { recursive: true });
for (const [name, url, author] of PHOTOS) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download ${name}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(path.join(dir, name), buf);
  console.log(`Saved public/photos/${name} (${(buf.length / 1024).toFixed(0)} KB), photo by ${author} on Unsplash`);
}
console.log("Done. Restart `npm run dev` (or rebuild) to use the local copies.");
