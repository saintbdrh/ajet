// Lists the English wording that the Chinese pages (/zh) still show in English: every built-in dictionary string and every built-in
// { mn, en } text with no line in lib/zh-phrases.ts. Prints JSON (an array of strings). Usage: node scripts/zh-missing.mjs [--all]
// --all lists every string, translated or not. Saved database text is not included; run against a page with the browser for that.
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
const missing = new Set();
globalThis.__zhMissing = missing;
const { root } = await import('../tests/helpers/ts-resolve.mjs');
const { zhPhrases } = await import('../lib/zh-phrases.ts');
const all = process.argv.includes('--all');
const skip = /\.(test|d)\.ts$|lib\/(db|storage|staff-db|admin|notification|email|sms|env|api-|content-revisions|quote-workflow|flight-completion)/;
const files = [];
const walkDir = (dir) => { for (const name of readdirSync(dir)) { const path = join(dir, name); if (statSync(path).isDirectory()) walkDir(path); else if (path.endsWith('.ts')) files.push(path); } };
walkDir(join(root, 'lib'));
const found = new Set();
const source = new Map();
let current = '';
const isText = (s) => typeof s === 'string' && /[A-Za-z]/.test(s) && !/^(\/|https?:|#|[a-z0-9_-]+$)/.test(s.trim());
const seen = new WeakSet();
const visit = (value, depth = 0) => {
  if (!value || typeof value !== 'object' || seen.has(value) || depth > 12) return;
  seen.add(value);
  if (typeof value.mn === 'string' && typeof value.en === 'string' && isText(value.en)) { found.add(value.en.trim()); if (!source.has(value.en.trim())) source.set(value.en.trim(), current); }
  if (typeof value.titleEn === 'string') for (const key of ['titleEn', 'bodyEn', 'altEn', 'excerptEn', 'summaryEn']) if (isText(value[key])) {
    found.add(value[key].trim());
    if (key === 'bodyEn') for (const p of value[key].split(/\n\s*\n/)) if (isText(p)) found.add(p.trim());
  }
  for (const item of Array.isArray(value) ? value : Object.values(value)) visit(item, depth + 1);
};
for (const file of files) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (skip.test(rel) && !rel.startsWith('lib/text/')) continue;
  try {
    current = rel;
    const before = new Set(missing);
    const mod = await import(pathToFileURL(file).href);
    for (const text of missing) if (!before.has(text) && !source.has(text)) source.set(text, rel);
    for (const value of Object.values(mod)) visit(value);
  } catch (error) { console.error(`skip ${rel}: ${String(error.message).slice(0, 100)}`); }
}
for (const text of found) if (!Object.hasOwn(zhPhrases, text)) missing.add(text);
const adminOnly = new Set(['lib/ui-text-catalog.ts', 'lib/mongolia-locations.ts']);
const staffSms = (t) => /^A-JET: .*\{/.test(t); // staff text messages stay Mongolian or English
const out = [...(all ? new Set([...found, ...missing, ...Object.keys(zhPhrases)]) : missing)].filter(isText).filter((t) => !/\n\s*\n/.test(t) && (all || (!adminOnly.has(source.get(t) ?? '') && !staffSms(t)))).sort();
if (process.argv.includes('--from')) { const want = process.argv[process.argv.indexOf('--from') + 1]; console.log(JSON.stringify(out.filter((t) => (source.get(t) ?? '?') === want), null, 1)); } else if (process.argv.includes('--sources')) { const counts = {}; for (const t of out) { const f = source.get(t) ?? '?'; counts[f] = (counts[f] ?? 0) + 1; } console.log(counts); } else process.stdout.write(JSON.stringify(out, null, 1));
