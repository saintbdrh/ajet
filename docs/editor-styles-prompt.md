# Prompt: live editor step 2, style tools (paste into Claude Code in VS Code)

You are working in the Ajet repo (Next.js 16, bilingual mn/en helicopter charter site), branch `feat/interactions`.
Read CLAUDE.md and AGENTS.md first and follow them. Never commit, push or deploy unless I ask. Ask before adding a package.
Test every change in the browser (`npm run dev`, http://localhost:3000, admin at /admin → "Сайтыг шууд засах").

## Already done (uncommitted in the working tree)
- Descriptions under headings and cards are hidden by one CSS block near the end of `app/identity.css` ("Descriptions hidden for now").
- Line breaks typed in the editor show on the page: the `white-space: pre-line` rule at the end of `app/identity.css`.
- Every public text is clickable in the live editor (`components/editor/*`): `lib/editor-fields.ts` `editorUiFields()` adds the
  "All other text" fields (`lib/ui-text-catalog.ts`); `components/editor/bind.ts` finds elements by their text.
- 27 of 28 home images are photo slots (`lib/photo-slots.ts`: home-fleet-*, home-dest-*, home-service-<id>, home-pad-*), rendered
  through `slotPhoto()` in `lib/photos.ts` with `data-slot`, so the editor can swap them and move their focus point.
- Joined texts were split into their own `<span>`s so each one binds (booking forms: "not confirmed" note + reply time).

## Task: style tools in the on-site editor
A clicked text or image gets style controls; the result is saved and shown to visitors.
1. Text: alignment (left / center / right / justify), text size (percent of the design size, 70–250%), optional bold.
2. Image: width (percent of its box) and position, besides the existing focal point.
3. Move: nudge any bound text or image by x/y (CSS `translate`, so the layout around it does not break).
4. Undo (ctrl+z) and the publish review list include style changes, like text and photo changes today.

### Suggested design (check it against the code first)
- Storage: new migration with the next free number (`migrations/0039_element_styles.sql`), table
  `element_styles (page TEXT, target TEXT, style JSONB, updated_by TEXT, updated_at TIMESTAMPTZ, PRIMARY KEY (page, target))`.
  `page` = route without locale (`/quote`, `/`); `target` = field key (`data-ajet-key`) or slot key (`data-ajet-slot`) plus its
  occurrence index on the page, falling back to a CSS path from `main`. Document the limit: a style follows the element only while
  the page structure stays the same.
- API: `app/api/admin/styles/route.ts` (GET, PUT) following the Admin API pattern in CLAUDE.md (`requireAdmin`, zod, `{ ok }`,
  audit log like `app/api/admin/layout/route.ts`). Validate: align enum, size 50–300, width 20–200, x/y −600..600.
- Visitors: the public layout loads the rules (`lib/content.ts`, none without a database) and a small client component like
  `components/UiTextScope.tsx` finds the elements the way the editor does and applies the styles. Avoid layout shift.
- Editor: controls in `components/editor/TextPanel.tsx` / `PhotoPanel.tsx` (or a floating bar beside the element), staged in the
  same draft as text and photos (`SiteEditor.tsx` `changes`, `publish()`), listed in `ChangesPanel.tsx`.
- Editor wording in `components/editor/strings.ts` (mn + en). Public look only in `app/identity.css` with tokens.
- Update `docs/api.md`, `docs/database.md` and the README admin features for the new table and route.

### Done when
- In the editor I click the "Анхаарах" note on /mn/quote, center it and make it larger, publish, reload as a visitor, and see it.
- I make a home destination card photo smaller and move it, publish, and see it as a visitor.
- `npm run typecheck`, `npm test` and `npm run check:site` (dev server on port 3100) pass, with tests for the API validation.
