// Smaller copies of the company photographs (public/img/ajet/*.webp) for phones and small tiles.
//
// For every photo it writes public/img/ajet/w800/<name>.webp and public/img/ajet/w1200/<name>.webp (never wider than the original).
// Pages offer them with srcset (photoSrcSet in lib/media.ts), so a 380px tile no longer downloads a 1600px photo.
// Run after adding or replacing a photo: npm run photos:sizes  (tests/photo-sizes.test.mjs fails while a copy is missing).
import { readdir, mkdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const folder = join(root, "public", "img", "ajet");
const widths = [800, 1200]; // keep in step with PHOTO_WIDTHS in lib/media.ts

const files = (await readdir(folder)).filter((name) => name.endsWith(".webp"));
let written = 0;
for (const width of widths) {
  const out = join(folder, `w${width}`);
  await mkdir(out, { recursive: true });
  for (const name of files) {
    const source = join(folder, name);
    const target = join(out, name);
    // Skip copies that are already newer than their original.
    const [from, to] = await Promise.all([stat(source), stat(target).catch(() => null)]);
    if (to && to.mtimeMs >= from.mtimeMs) continue;
    await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(target);
    written++;
  }
}
console.log(`${files.length} photos, ${written} copies written (${widths.map((w) => `${w}px`).join(", ")}).`);
