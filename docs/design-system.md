# Design system

The public site follows the A-JET Visual Identity (October 2026). "VI p.N" below refers to its pages.

## How the styles are organised

`app/public.css` is the only stylesheet the public layout imports. It puts everything into three levels; a later level always wins, whatever the selector:

| Level | Contents | Rule |
|---|---|---|
| `vendor` layer | Leaflet map CSS | Do not edit |
| `legacy` layer | The 13 page and component files written before November 2026 (`globals.css`, `site.css`, `homepage.css`, `public-glass.css` and others) | No new files; fix in place only when removing something |
| unlayered | `app/identity.css` | The brand rules. Change the look here |

`app/tokens.css` holds every colour, type size and radius. `identity.css` uses only those tokens. The admin area (`app/admin`) has its own stylesheets and is not affected.

## Colour (VI p.7, p.8)

Seven colours, no others: space blue `#022636`, black, grey `#E0E0E0`, white, dark grey `#272727`, sky blue `#2E7DAC`, gold sand `#DDBA9E`.

- Every page is one dark surface: black. Sections are told apart by hairlines and space, not by colour. Space blue appears only inside panels and cards (service cards, the fare card, planner panels). There are no light sections.
- Gold sand is a rare accent: labels on dark, the primary hero button, hairlines, the selected state in the planner.
- Text on black is white; secondary text is white at about 72% (`--ajet-paper-72`). Beware of dark text on a dark surface: the legacy layer redefines some brand tokens inside `.atlas-page` and `.lake-tour`, which is how unreadable text appeared before.

## Type (VI p.12, p.13)

| Role | Face | Setting |
|---|---|---|
| Home hero headline (`.studio-return h1`) | Display | Extra bold, wide capitals (`font-stretch: 151%`). The only headline in capitals (VI p.25) |
| Page titles and section headings (`h1`, `h2`) | Manrope | Bold, sentence case, tight tracking: `--ajet-type-display-l` for page titles, `-m` for sections, `-s` inside forms, dialogs and lists |
| Labels (`.eyebrow`) | Display | Bold, capitals, 10px, slight tracking, no rule line |
| Sub-headings (`h3`) | Manrope | Semibold, sentence case |
| Lead paragraph (`.lede`) | Manrope | Light |
| Body, buttons, navigation | Manrope | Regular and semibold, sentence case |

The hero has its own, smaller size because capitals in the wide display face take much more room than sentence case. `h2` inside a form, dialog, list item, card or `.subhead` uses the small display size.

**The display face is a stand-in.** The identity specifies Benzin, a licensed font, and no web files have been supplied. Labels and the hero headline use Roboto Flex at its widest setting (`font-stretch: 151%`), chosen because it contains the Mongolian letters Ө and Ү. Unbounded looks closer to Benzin but lacks those letters. To install Benzin, follow the commented block in `lib/fonts.ts`; `--ajet-font-display` already prefers `--font-benzin`, so no CSS changes are needed.

## Shape

Three radii: `--ajet-radius-control` (4px, inputs), `--ajet-radius-panel` (20px, panels and images), `--ajet-radius-pill` (buttons and tags, VI p.22). Rows of equal items use open columns under a hairline, not boxes. Numbered markers appear only where the content is a real sequence (the three-step process, the request form).

## Checks made on 11 November 2026

Run against the dev server on all 18 public page types, English at 1440px and 800px, Mongolian at 390px (and 360px on five pages):

- Moving the legacy files into a layer changed no computed style (fingerprints of every element on six pages matched).
- No light surface is left: a scan for wide elements with a light background finds only a photograph.
- No text has a contrast ratio under 3:1 against its background, including text on gradients (0 groups at every width).
- No heading, paragraph, link or button overflows its box, and no page scrolls sideways (0 problems at every width).
- Mongolian headlines render in one face (Ө and Ү present), and the Mongolian capitals hero fits on a 390px phone.
- `npm run check:site` passes on 34 routes, with `CHECK_SEO=1` as well.

These checks used Playwright from outside the repository; they are not part of `npm test`.

## Open items

1. Install licensed Benzin when the files arrive.
2. `@fontsource/noto-serif` is no longer imported by the public site and can be removed from `package.json`.
3. The legacy layer still contains off-brand colour values that `identity.css` now overrides (a cream, a champagne gold, blue-blacks, and token redefinitions under `.atlas-page`). Deleting them at the source would shrink the CSS; do it with before and after screenshots.
4. The 3D viewer and the planner map were not restyled beyond type and contrast.
5. A few form controls still fall back to Arial or a monospace face instead of Manrope.

## Home page (11 November 2026)

- The hero film fills the screen with the words bottom-left over a gradient; on phones the whole film frame sits above the copy in normal flow, so long Mongolian text and large text sizes cannot overlap or clip.
- Service cards lead with a photograph, then a title and two lines. Routes below are text columns with the link under its text.
- The header is flat and full width, and the page uses one 1200px container.
- The feel (restrained dark pages, big headlines, large photography, one repeated section pattern) was informed by another operator's site. Layout, copy, colours and photography are all A-JET's own.

## Editable text

Most headings, introductions, buttons and links can be changed by staff on the admin Text screen ([cms-text-inventory.md](cms-text-inventory.md)), so layouts must tolerate longer text than the defaults, especially in Mongolian. Check new sections at 390px with a long Mongolian headline. Text edits never change styles; visual rules stay in `identity.css`.

New visual rules belong in `identity.css`.

## Landscape photography

Location photos for the home hero and route cards are freely licensed images from Wikimedia Commons, stored as WebP in `public/img/places`. `lib/place-photos.ts` records each one's author, licence and source page; the footer credit line lists them automatically. To add one, download it from Commons, convert it to WebP (about 2000 px wide for full-bleed, 1400 px for cards), and add an entry with author, licence and source. Use only CC0, CC BY or CC BY-SA images, and never photos of other operators' aircraft.

## Date and time choices

Forms use `components/DatePicker.tsx` instead of the browser's date and time boxes:

- `DateField` offers Today, Tomorrow and This Saturday, plus a calendar. Past days are disabled, and the arrow keys move between days. `inline` shows the calendar open, as on the request form; without it, the calendar opens from a button, as in the planner. A hidden native date input keeps the required and minimum-date checks and the browser's validation message.
- `TimeField` shows Flexible, then whole-hour times grouped into morning, afternoon and evening. An empty value means flexible.
- Mongolian month and day names are written out in the component, because browsers often lack Mongolian date data.

## Figma design (November 2026)

The public site follows the designer's Figma file "Ajet", frame "Desktop - 10" (1440 × 8466). The design is implemented in `app/identity.css` under "Figma design" with `fig-*` classes. The home page is `app/[locale]/page.tsx` plus `components/home/*`; the header and footer are `components/SiteHeader.tsx` and `components/SiteFooter.tsx`.

- **Colours (exact Figma values):**
  - navy `#002739` (`--ajet-space`)
  - blue `#007FB0` (`--ajet-sky`)
  - gold `#E4B89B` (`--ajet-gold`)
  - text `#E0E0E0`
  - dark button `#272727`
  - Sections run from black to navy, the gradients copied from the file.
- **Type:**
  - **Headlines:** the wide display face. That's Benzin; until its licensed files are added, the stand-in in `lib/fonts.ts`.
  - **Body:** Manrope.
  - **Weights:** headlines are ExtraBold (800); the hero subtitle is Manrope ExtraLight (200). The designer supplied Manrope ExtraLight, Bold and ExtraBold, which the site already loads from Google Fonts.
  - **Sizes at 1440px:** 100px hero, 76px section titles, 32px card titles, 24px intros, 20px body and buttons. They were measured from the Figma glyphs: the stand-in at these sizes matches the design's headline widths within 1px. They scale down with `clamp()`.
- **Layout:** a 1196px column (122px side margins at 1440), a 22px card gap, 8px corners everywhere, and 62px-tall buttons.
- **Components:**
  - Hero with a quote bar. It opens the journey planner with the route, date and party filled in.
  - Aircraft band, fed from the Fleet data.
  - Photo cards with bottom gradients.
  - Navy cards with blue 1px borders.
  - Pin links.
  - Header: on desktop (over 960px) the earlier header with the logo, three main links, the language switch and the request button. At 960px and below, the Figma header: the logo plus one "language | Menu" box, whose menu opens a full panel listing every page.
  - Footer with four link columns.
- **Other pages** use the same background, headline face, column, cards and buttons through the shared rules after "Other pages in the Figma style".
- **Photos:** the six photos embedded in the Figma file are in `public/img/design`, as supplied by the designer.
- **Placeholder figures in the design are not published:** the Yargait hangar elevation, the 21,700+ pilot hours and the partner helipad names. The large photo band shows the "Everywhere in Mongolia" text, plus real flight statistics once any are recorded. The landing-site cards show the destinations from the admin.
