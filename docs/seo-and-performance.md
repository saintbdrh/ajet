# SEO, media and performance notes

## SEO

Everything below is controlled by `PUBLIC_SITE_URL` (Worker var in `wrangler.jsonc`, or `.dev.vars` locally). It must be an https URL and not localhost.
When it is empty the site deliberately stays out of search: the layout emits `noindex`, `robots.txt` disallows everything, the sitemap is empty, and the helpers below do nothing. Set it before launch.

| Piece | Where | What it does |
|---|---|---|
| `withSeo(locale, path, base)` | `lib/seo.ts` | Adds canonical, hreflang (`mn`, `en`, `x-default` = `mn`) and Open Graph (title, description, url, locale, image) to a page's metadata |
| JSON-LD | `components/JsonLd.tsx`, `lib/seo.ts` | Organization + WebSite in the layout, FAQPage on `/faq`, Service on `/services/[service]` |
| Sitemap / robots | `app/sitemap.ts`, `app/robots.ts` | Every public path in both locales with language alternates; `/admin`, `/api/` and the quote pages are disallowed |

Structured data is built only from text already shown on the page. It contains no prices, ratings or safety claims (see `client-brief-2026-11-03.md`).

**Adding a public page**
1. In the page, rename `generateMetadata` to `baseMetadata` and add a wrapper that calls `withSeo(locale, "/your-path", await baseMetadata(props))` (copy any existing page; the home page uses an empty path).
2. Add the path to `app/sitemap.ts`.
3. Keep `/quote` and its response page out of search.

**Checking it.** Production mode refuses to start without `DATABASE_URL`, so check in dev mode:
`PUBLIC_SITE_URL=https://example.test npx next dev -p 3100`, then in another terminal `CHECK_SEO=1 npm run check:site`. Without `CHECK_SEO` the script only checks that all 34 routes return 200 with a heading.

## Media

- The home hero is a CSS crossfade of four landscape photos (`components/HeroPhotos.tsx`, `public/img/places`, about 0.2–0.5 MB each as WebP); only the first loads with high priority. The older hero films still live in `public/films` but the home page no longer uses them. `ajet-hero.mp4` is 1080p (the original was 2560x1440, 8.5 MB, now about 1.3 MB) and `ajet-hero-production.mp4` was re-encoded (5.7 MB to about 1.5 MB). Both scored about 0.995 SSIM against the originals. Command used:
  `ffmpeg -i in.mp4 -an -vf scale=1920:1080 -c:v libx264 -preset veryfast -crf 26 -pix_fmt yuv420p -movflags +faststart out.mp4`
- The hero poster is `public/img/ajet-hero-poster.webp` (36 KB; the PNG it replaced was 2.3 MB). Use WebP, quality about 82, at most 2560 px wide, for new images.
- `HeroFilm` already waits until after first paint and skips video on slow connections, data saver and reduced motion. Keep that behaviour.
- Cross-fading slideshows (`TileSlideshow`; the home aircraft band `AircraftBand` cross-fades two photos) put only the photo on show and the next one on the page (`lib/use-loaded-slides.ts`). Their photos are stacked in one place, so `loading="lazy"` alone fetched every one as soon as the slideshow came near the screen.
- A lazy `MediaView` video gets its file only when it comes within 400 px of the screen; the poster shows until then. With `autoPlay` the browser otherwise downloads the whole film on page load.
- Measured on the production build (December 2026): the home page's first load of photos and video went from about 2.8 MB to about 0.37 MB. Server response time is 5–20 ms per page once warm, so remaining weight is mostly JavaScript (about 430 KB) and fonts (about 200 KB, nine files).

## Open items (not done, with the reason)

1. **HTML caching in `app/[locale]/layout.tsx`.** The layout stays `force-dynamic`: during `next build`, `getDatabase()` returns null (`NEXT_PHASE=phase-production-build`), so removing it would prerender the placeholder fallback content. The database cost of per-request rendering is handled one level down instead — the public loaders in `lib/content.ts` are cached under the `public-content` tag with a 300 s safety net, and every admin write calls `revalidatePublicContent()` (`lib/content-cache.ts`). One visitor now reads content from the data cache instead of running five queries. Prerendering with real data is still a separate, larger change: it needs a build that can reach the database and a `npm run cf:preview` test.
2. **CSS loading.** The public layout now imports one entry file, `app/public.css` (see `design-system.md`), but it still bundles all 13 legacy stylesheets (about 223 KB raw). `planner.css` and `flight-scene.css` are only needed on some pages. Moving imports changes the cascade order, so do it with before/after screenshots.
3. **Unreferenced assets.** `ajet-aircraft-front.png`, `ajet-aircraft-rear.png`, `ajet-aircraft-side.png` (about 3.7 MB), `hero.jpg`, `mountains.jpg` and `lake.jpg` are not referenced in code. Media keys starting with `/img/` can also come from the database, so check the admin content before deleting.
4. **Old names.** Worker `tenger-air`, bucket `tenger-opennext-cache` and package `heli-site`. Renaming the Worker changes the deployment identity, so plan it with the Cloudflare setup.
5. **Brand font.** Benzin is not installed; a stand-in is used (see `design-system.md`).
6. **Meta descriptions.** Most pages inherit the site-wide description. Per-page descriptions in both languages would help search results.
7. **`package.json` has no `"type": "module"`.** `npm test` prints a harmless module-type warning.