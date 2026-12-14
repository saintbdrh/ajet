// Lets tests load the app's TypeScript files directly with Node.
// "@/x" is the app alias, and lib files import siblings without an extension; resolve both to .ts.
// Import this helper first, then load app modules with a dynamic import() so the hook is active.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      const base = join(root, specifier.slice(2));
      const file = ['.ts', '.tsx', '/index.ts'].map((ext) => base + ext).find(existsSync);
      if (file) return next(pathToFileURL(file).href, context);
    }
    if (specifier.startsWith('./') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL?.endsWith('.ts')) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return next(candidate.href, context);
    }
    // next/server, next/cache, …: the package has no "exports" map, so ESM needs the file extension (as Next's bundler adds it).
    if (/^next\/[\w/-]+$/.test(specifier) && /\.tsx?$/.test(context.parentURL ?? "")) return next(`${specifier}.js`, context);
    return next(specifier, context);
  },
});
