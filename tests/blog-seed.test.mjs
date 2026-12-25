// The built-in helicopter posts (lib/blog-seed.ts) and migration 0036 carry the same posts: the site shows the first until the
// table exists, then the second. This keeps their ids, titles and photos in step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const seed = await readFile(new URL("../lib/blog-seed.ts", import.meta.url), "utf8");
// The posts are written by 0036 (helicopter posts), 0045 (the first partners post),
// 0046 (one post per partner and resort), 0047 (the partners' own photos) and 0054 (no photo shown twice).
const sql = (await Promise.all(["0036_blog_helicopter_posts.sql", "0045_blog_partners_post.sql", "0046_blog_partner_posts.sql", "0047_blog_partner_photos.sql", "0054_no_repeated_photos.sql", "0056_baatarvan_name.sql", "0059_partner_posts_miat_technics_salus.sql", "0067_blog_guest_transfers.sql", "0068_blog_guest_transfers_photo.sql", "0069_blog_guest_transfers_real_photo.sql", "0070_blog_guest_transfers_helipad_photo.sql", "0071_blog_guest_transfers_suv_photo.sql", "0072_partner_posts_zula_wording.sql", "0076_resort_spelling.sql"]
  .map((file) => readFile(new URL(`../migrations/${file}`, import.meta.url), "utf8")))).join("\n");

test("every built-in blog post is in a blog migration with the same id, titles and photo", () => {
  const ids = [...seed.matchAll(/post\("([^"]+)"/g)].map((match) => match[1]);
  const titles = [...seed.matchAll(/title: "([^"]+)"/g)].map((match) => match[1]);
  const images = [...seed.matchAll(/"(\/img\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(ids.length >= 1, "no posts found in lib/blog-seed.ts");
  assert.equal(titles.length, ids.length * 2, "each post needs a Mongolian and an English title");
  for (const value of [...ids, ...titles, ...images]) assert.ok(sql.includes(`$t$${value}$t$`) || sql.includes(`'${value}'`), `the blog migrations are missing ${value}`);
});
