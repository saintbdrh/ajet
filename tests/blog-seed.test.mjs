// The built-in helicopter posts (lib/blog-seed.ts) and migration 0036 carry the same posts: the site shows the first until the
// table exists, then the second. This keeps their ids, titles and photos in step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const seed = await readFile(new URL("../lib/blog-seed.ts", import.meta.url), "utf8");
const sql = await readFile(new URL("../migrations/0036_blog_helicopter_posts.sql", import.meta.url), "utf8");

test("every built-in blog post is in migration 0036 with the same id, titles and photo", () => {
  const ids = [...seed.matchAll(/post\("([^"]+)"/g)].map((match) => match[1]);
  const titles = [...seed.matchAll(/title: "([^"]+)"/g)].map((match) => match[1]);
  const images = [...seed.matchAll(/"(\/img\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(ids.length >= 1, "no posts found in lib/blog-seed.ts");
  assert.equal(titles.length, ids.length * 2, "each post needs a Mongolian and an English title");
  for (const value of [...ids, ...titles, ...images]) assert.ok(sql.includes(`$t$${value}$t$`), `migration 0036 is missing ${value}`);
});
