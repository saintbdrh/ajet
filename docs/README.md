# Ajet technical docs

Diagrams use [Mermaid](https://mermaid.js.org/) and render on GitHub and in VS Code (with a Mermaid preview extension).

| Doc | What it covers |
|---|---|
| [architecture.md](architecture.md) | System overview, request paths, code layout, environment variables |
| [database.md](database.md) | ERD, every table and column, status values, migrations |
| [api.md](api.md) | Every page and API endpoint: method, role, input, responses |
| [auth.md](auth.md) | Staff auth (Cloudflare Access + roles), client quote links, quote form protection |
| [flows.md](flows.md) | Quote lifecycle state machine and sequence diagrams for the main flows |
| [cms-text-inventory.md](cms-text-inventory.md) | Every public string: which 180 are editable on the Text screen, where defaults live, what is excluded and why |
| [releases/2026-11-feat-ec145-hero-animation.md](releases/2026-11-feat-ec145-hero-animation.md) | Change notes for the November 2026 push: deploy steps, every change by area, verification, known issues |
| [deploy-vps.md](deploy-vps.md) | Running the site on a VPS with Docker: settings, first deploy, updates, HTTPS and staff login |
| [design-system.md](design-system.md) | Brand colours, type, shapes, how the stylesheets are layered, where to change the look |
| [seo-and-performance.md](seo-and-performance.md) | SEO setup (`PUBLIC_SITE_URL`, canonical, JSON-LD), media guidelines, open performance items |

Current state (2026-11): Postgres (Neon in production) and S3-compatible file storage (Cloudflare R2 in production, RustFS in Docker locally) are portable. Admin auth (Cloudflare Access) and hosting (Workers via OpenNext) are still Cloudflare-specific; the target host is Vercel, with a VPS possible later.

Tooling: TypeScript is pinned to 6.x because `typescript-eslint` (used by `eslint-config-next`) refuses to load against TypeScript 7.0. Revisit when typescript-eslint supports the native compiler.
