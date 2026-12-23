# Design system

The public site follows the A-JET Visual Identity (October 2026). "VI p.N" below refers to its pages.

## How the styles are organised

`app/public.css` is the only stylesheet the public layout imports. It puts everything into three levels; a later level always wins, whatever the selector:

| Level | Contents | Rule |
|---|---|---|
| `vendor` layer | Leaflet map CSS | Do not edit |
| `legacy` layer | The ten page and component files written before November 2026 (`globals.css`, `site.css`, `homepage.css`, `public-glass.css` and others) | No new files; fix in place only when removing something |
| unlayered | `app/identity.css` | The brand rules. Change the look here |

`app/tokens.css` holds every colour, type size and radius. `identity.css` uses only those tokens. The admin area (`app/admin`) has its own stylesheets and is not affected.

## Colour (VI p.7, p.8)

Seven colours, no others: space blue `#022636`, black, grey `#E0E0E0`, white, dark grey `#272727`, sky blue `#2E7DAC`, gold sand `#DDBA9E`.

- Every page is one dark surface: black. Sections are told apart by hairlines and space, not by colour. Space blue appears only inside panels and cards (service cards, the fare card, planner panels). There are no light sections.
- Gold sand is a rare accent: labels on dark, the primary hero button, hairlines. What is chosen in a form is sky blue.
- Text on black is white; secondary text is white at about 72% (`--ajet-paper-72`). Beware of dark text on a dark surface: the legacy layer redefines some brand tokens inside `.atlas-page` and `.lake-tour`, which is how unreadable text appeared before.

## Type (VI p.12, p.13)

| Role | Face | Setting |
|---|---|---|
| Home hero headline (`.nd-hero h1`) | Display | Bold, wide. The only headline in capitals (VI p.25) |
| Page titles and section headings (`h1`, `h2`) | Display | Bold, sentence case: `--nd-display-l` (52px at 1440) for page and section titles, `--ajet-type-display-s` inside forms, dialogs and lists |
| Labels (`.eyebrow`) | Display | Bold, capitals, 10px, slight tracking, no rule line |
| Sub-headings (`h3`) | Manrope | Semibold, sentence case |
| Lead paragraph (`.lede`) | Manrope | Light |
| Body, buttons, navigation | Manrope | Regular and semibold, sentence case |

The hero has its own, smaller size because capitals in the wide display face take much more room than sentence case. `h2` inside a form, dialog, list item, card or `.subhead` uses the small display size.

**The display face is Benzin.** The client supplied the files on 16 December 2026; `app/fonts` holds WOFF2 copies of the two weights the site uses (600 and 700), loaded as `--font-benzin` in `lib/fonts.ts`. It has the Mongolian letters Ө and Ү but not ₮, № or arrows, which fall back to the next font. It replaced the Roboto Flex stand-in. Benzin is a licensed font: the web licence is the client's to hold.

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

1. Done: Benzin is installed (16 December 2026).
2. The legacy layer still contains off-brand colour values that `identity.css` now overrides (a cream, a champagne gold, blue-blacks, and token redefinitions under `.atlas-page`). Deleting them at the source would shrink the CSS; do it with before and after screenshots.
3. The planner map was not restyled beyond type and contrast.
4. A few form controls still fall back to Arial or a monospace face instead of the text face.

## Home page (11 November 2026)

This earlier Figma layout is superseded by the December 2026 home-page design below.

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

Every form opens the same pickers instead of the browser's date, time and number boxes: `TripDates` (one month, full days greyed out), `TimeWheel` (departure time, 05:00 to 19:00: `DEPARTURE_TIMES` in `lib/flight-locations.ts`) and `PassengerWheel` (people, and hours on the ground in the planner). On a phone they are sheets from the bottom of the screen. They are in `components/booking/`; see "The navy form" below for their colours.

## Figma design (November 2026)

The public site follows the designer's Figma file "Ajet", frame "Desktop - 10" (1440 × 8466). The design is implemented in `app/identity.css` under "Figma design" with `fig-*` classes. The home page is `app/[locale]/page.tsx` plus `components/home/*`; the header and footer are `components/SiteHeader.tsx` and `components/SiteFooter.tsx`.

- **Colours (exact Figma values):**
  - navy `#022636` (`--ajet-space`, Space Blue in the Style Guide; the November file had `#002739`)
  - blue `#2E7DAC` (`--ajet-sky`)
  - gold `#DDBA9E` (`--ajet-gold`)
  - text `#E0E0E0`
  - dark button `#272727`
  - Sections run from black to navy, the gradients copied from the file.
- **Type:**
  - **Headlines:** the wide display face, Benzin (`lib/fonts.ts`).
  - **Body:** Manrope (`lib/fonts.ts`, `next/font/google`), as in the Figma Style Guide; the admin uses it too. It replaced TT Commons Pro on 15 December 2026. The client supplied that font, and its file is still in `app/fonts`.
  - **Weights:** headlines are Bold (700), which matches the December frames' stroke thickness (the November file used ExtraBold, 800); the hero subtitle is ExtraLight (200). The text face is variable, 200 to 800.
  - **Sizes at 1440px (the Figma text styles, read from Desktop Design V1 on 15 December 2026):** 92px hero, 60px page and section titles, 48px figures, 28px card titles, 24px intros and figure labels, 22px footer headings, 20px footer links, 18px navigation and buttons, 16px body. They are the `--nd-*` variables in `identity.css` and scale down with `clamp()`.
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

## Design of December 2026

The designer's newer frames (SVG exports, not in the Figma file) cover the home page, Services (with the request pop-up), Plan Your Journey, Blog (list and post) and About Us. They are implemented in `app/identity.css` under "Design of December 2026" with `nd-*` classes, after the older `fig-*` rules so they win.

- **System colours (Style Guide):** Error `#F0A39C` (`--ajet-error`, error text on dark panels), Success `#9BC9B4` (`--ajet-success`), Warning `#E3C68B` (`--ajet-warning`). Error text on white fields and in the admin keeps the darker `--ajet-danger` `#A04024`, because `#F0A39C` is unreadable on white.
- **Colours (tokens in `app/tokens.css`):** gold `#DDBA9E` (`--ajet-gold`), blue `#2E7DAC` (`--ajet-sky`), card navy `#022636` (`--ajet-card`), card line `#214454` (`--ajet-line`), muted text `#92A7B3` (`--ajet-muted`), slate `#3E5D6C` (`--ajet-slate`), mist `#C5D3DB` (`--ajet-mist`). Pages run from black to navy (`--ajet-page`).
- **Title sizes (calmer than the design, at the client's request, 22 December 2026):** section and page titles 52px at 1440 (`--nd-display-l`, the design says 60px), figures 48px (`--nd-display-m`), card names and the headings beside the Work With Us forms 28px (`--nd-card-title`), body text 16px (since 23 December 2026 it grows to 18px at 1440, `--nd-body`, and stops at about 70 characters a line), buttons and links 18px, small print (notes, captions, map names) 14px, labels never under 12px (`--ajet-type-label`), figure captions 18px, 128px between sections (`--nd-section`). The design's capital heights (47px and 38px) would be 66px and 53px in the stand-in; the client found that tiring to look at.
- **Feature panels** (home destinations, blog and Lounge, `components/home/HomeEditorial.module.css`): one fixed photo (no slideshow; only the pop-ups have more photos, changed with arrows) that melts into navy under the words, at the client's request (December 2026). In the destination and blog panels the photo takes two thirds of the width, on alternating sides, so the aircraft stays clear of the text; descriptions stop at four lines (the window a panel opens has the whole text). A panel never gets taller than the screen. On a phone the photo sits on top; destinations stack and the blog stories swipe sideways with the next one peeking in.
- **Home figures:** the design's 3 + 2. The owner's figures from the Text screen (years, flight record, hours, and fact 2 when filled in) share the first row; the aircraft name and its seats from the Fleet data form the second (`lib/company-stats.ts`, `.is-wide`).
- **Page titles:** inner pages open with a gold display title (`.nd-page-title`) and a muted line under it (`.nd-lede`), in `.nd-pagehead`. Section titles with a white bar before them are `.nd-bar-title`.
- **Cards:** photo cards with a dark gradient and the text on the photo (`.nd-blog-card`; the service and destination cards use it too and open in a pop-up, `ServicePeek`); navy cards with a blue 1px border (`.nd-tile`, `.nd-partner`, `.nd-pad`). Card titles use the body face, not the display face. A whole card is clickable through its title link (`.nd-stretch`).
- **Buttons:** outlined, 8px corners (`.nd-button`, `--small`, `--blue`); a full-width outlined link (`.nd-wide-link`); "Discover more →" (`.nd-more`).
- **Closing band:** `CtaBand` (`components/home/HomeSections.tsx`) — "Tell us where you'd like to go." and Request a quote — ends Services, About and every blog post.
- **Home weather:** a lazy-loaded Windy wind map centered on Ulaanbaatar, with a link to the Aviation Meteorological Center and an informational-only flight-safety disclaimer.
- **Header and footer:** desktop links Home, Services, Plan Your Journey, Blog, About Us, Contact plus the language switch; the footer has the logo rule, Services / Company / Help / Contact columns and the social icons when their addresses are filled in.
- **Photos:** helicopters are shown in the A-JET livery (`public/img/ajet/ec145-*`, edited from the client's photos). Photos saved on the admin screens override the defaults.
- **Left out on purpose:** the design's "16 Passengers" (the site says 8 seats per helicopter, from the Fleet data), helipad descriptions and coordinates the data does not have (a helipad card opens a map with a pin once its coordinates are entered on the Routes screen), and the design's empty About page body (the existing About content stays under the new title).

**Large screens (23 December 2026).** The page is not scaled. Its width stops at 1440px (`--fig-max`), centred, and headings stop at their 1440 sizes, so a 1920 or 2560 monitor shows the same layout as before with every text at its normal size: body 18px, menu and buttons 18px, small print 14–16px, labels 12px. This replaced the 80% `zoom` that windows 1600 to 2399px wide had from 16 December, which shrank buttons, menus and small print below their laptop size and jumped back at 2400px. `var(--screen-h)` and `var(--screen-w)` are still the window's height and width; `pageScale()` (`lib/page-scale.ts`) now returns 1.

**Booking bar panels.** White, flush with their field, opening upwards because the bar sits at the bottom of the hero. On phones and tablets held sideways every panel is a modal sheet (`Sheet` in `components/booking/FieldPanel.tsx`): the page behind is dimmed and still, and a tap outside, a swipe down, Escape or Android's Back closes it. It stays above the keyboard. A panel never puts the cursor in a text box on a touch screen (`touchFirst()` in `lib/touch.ts`), because that opens the keyboard; with a mouse it still does. A sideways swipe turns the calendar's month, and a swipe up on the popular places opens the full list. On phones the helicopter keeps the upper 46% of the screen: the title starts below it and the hero grows instead of covering the photo. From 641 to 1280px the bar is two rows of three.

**The navy form (`.nf`).** The form of the Figma screen "Plan Your Journey", used by every form on the site: the request form (pop-up and `/quote`), the trip planner and its summary (`nf-dialog`, `nf-list`), partners, investors, job applications, the shop order and the client's offer (`nf-card`). It has slate outlines with 8px corners, muted labels inside the field, sky blue for what is chosen, one outlined button across the bottom with the small print under it. Date, time and people open the same pickers as the hero bar (`TripDates`, `TimeWheel`, `PassengerWheel`); the pickers have one set of rules and take their colours from `--pick-*`, white in `.nd-book` and navy in `.nf`. A new form takes the class `nf` instead of its own styles.

**Pop-ups and swipes.** Every pop-up `<dialog>` uses `useSwipeClose()` (`lib/swipe-close.ts`): pulling down closes it once its content is at the top; the photo pop-ups also close with a pull up from the end of their text. A new pop-up should call it too. On phones a pop-up leaves 12px of the page visible above it. Time and passengers are scroll wheels (`components/booking/WheelFields.tsx`), and the minutes come from `DEPARTURE_TIMES`, so only times the server accepts are offered. The request form keeps its own dark pickers; its place list uses the same sheet.

## Temporary copy density

Secondary descriptions under section headings and card titles are hidden by the final block in `app/identity.css`; their saved wording is unchanged. Section heads collapse to one column, and the home service list and card spacing stay compact when those lines are absent. Booking labels, prices, statistics, and operational or safety notes remain visible. The home hero fills one viewport; on phones its booking fields use a compact two-column layout.

## Motion (December 2026)

Interaction states only: nothing looks different at rest. The rules are in the "Motion" section at the end of `app/identity.css` (kept there rather than in a new stylesheet, as this file asks). The timings are tokens in `app/tokens.css`, and the shared helpers are in `lib/motion.ts`.

- **Timing:** easing `--ajet-ease` (cubic-bezier(0.22, 1, 0.36, 1)), durations `--ajet-dur-fast` 150ms, `--ajet-dur-base` 300ms, `--ajet-dur-slow` 450ms.
- **Press:** buttons scale to 98% for 100ms. This uses the separate `scale` property, so positioning transforms stay untouched.
- **Hover:** hover effects apply only under `(hover: hover)`. They are:
  - the text roll on primary buttons (`components/RollLabel.tsx`, with the arrow moving 4px)
  - the fill wipe on outlined buttons
  - the drawn underline on footer and secondary header links
  - the desktop navigation links, dimmed until hovered (no underline: the current page's link is in full white)
- **Submit buttons:** `components/SubmitButton.tsx` behaves the same in every public form.
  - While sending it shows a spinner, keeps its width and ignores a second click.
  - Then it shows a check and «Илгээгдлээ» / "Sent" for 1.4s.
  - Errors are announced politely (`aria-live="polite"`).
- **Errors:** a missing or invalid field shakes (3 times, 6px, 300ms) and takes focus (`flagInvalid` in `lib/motion.ts`). Request buttons are never left grey and silent: on click they say what is missing.
- **Copy buttons** show a check and «Хуулагдлаа» / "Copied" for 1.5s, using `copyText` in `lib/motion.ts` (clipboard API, with a fallback).
- **Offer approval** is a slide-to-confirm (`components/SlideToConfirm.tsx`).
  - A tap shows the hint and does not approve.
  - Enter or Space on the knob approves.
  - If the answer fails, the knob returns to the start.
- **Header:**
  - The header turns solid after 80px of scroll.
  - It hides while scrolling down and returns on scrolling up or on keyboard focus.
  - It never hides while the menu is open or a header field is focused.
  - The menu icon turns into ✕, labelled «Цэс нээх» / "Open menu" and «Цэс хаах» / "Close menu".
  - The mobile menu's rows rise in 40ms apart. Focus stays inside the open menu, Escape closes it and returns focus, and the page behind does not scroll.
- **Reduced motion:** nothing moves. States change instantly or with a plain fade. The spinner pulses instead of turning, fields do not shake, and the header fades instead of sliding (it stays focusable).
- **Behind flags, off by default** (`NEXT_PUBLIC_FEATURE_*=1` at build time, see `.env.example`). Both appear only at 799px and below.
  - `NEXT_PUBLIC_FEATURE_PLUS_MENU`: a floating contact button (`components/PlusMenu.tsx`) with Call, Messenger and Request a quote. Messenger appears only when the Facebook page is set on the Text screen.
  - `NEXT_PUBLIC_FEATURE_PILL_NAV`: a floating "Menu · Request a quote" pill.
