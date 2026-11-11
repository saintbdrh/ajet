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

- Pages are dark-led: black and space blue. Grey and white are the light surfaces, used for one or two sections per page.
- Gold sand is a rare accent: labels on dark, the primary hero button, hairlines, the selected state in the planner.
- On light surfaces, text is space blue and secondary text is space blue at 70% (`--ajet-ink-70`). Sky blue is not used for small text on grey because the contrast is too low.

## Type (VI p.12, p.13)

| Role | Face | Setting |
|---|---|---|
| Headlines (`h1`, `h2`) | Manrope | Bold, sentence case, `--ajet-type-display-xl/l/m/s` |
| Labels (`.eyebrow`) | Display | Bold, capitals, 10px, slight tracking, no rule line |
| Sub-headings (`h3`) | Manrope | Semibold, sentence case |
| Lead paragraph (`.lede`) | Manrope | Light |
| Body, buttons, navigation | Manrope | Regular and semibold, sentence case |

Display sizes are deliberately compact because the display face is wide. `h2` inside a form, dialog, list item, card or `.subhead` uses the small display size.

**The display face is a stand-in.** The identity specifies Benzin, a licensed font, and no web files have been supplied. Display labels use Roboto Flex at its widest setting (`font-stretch: 151%`), chosen because it contains the Mongolian letters Ө and Ү. Unbounded looks closer to Benzin but lacks those letters. To install Benzin, follow the commented block in `lib/fonts.ts`; `--ajet-font-display` already prefers `--font-benzin`, so no CSS changes are needed.

## Shape

Three radii: `--ajet-radius-control` (4px, inputs), `--ajet-radius-panel` (20px, panels and images), `--ajet-radius-pill` (buttons and tags, VI p.22). Rows of equal items use open columns under a hairline, not boxes. Numbered markers appear only where the content is a real sequence (the three-step process, the request form).

## Checks made on 11 November 2026

Run against the dev server on all 16 public page types, English at 1440px and Mongolian at 390px:

- Moving the legacy files into a layer changed no computed style (fingerprints of every element on six pages matched).
- No heading is larger than before inside a card, form or side panel, and no heading overflows its box.
- No text has a contrast ratio under 3:1 against its background, including text on gradients. This fixed older faults: the white "What helps us plan" box, the lake-tour route list, the cabin view switch, the planner's departure and destination switch, and the process step numbers and link.
- Mongolian headlines render in one face (Ө and Ү present).

These checks used Playwright from outside the repository; they are not part of `npm test`.

## Open items

1. Install licensed Benzin when the files arrive.
2. `@fontsource/noto-serif` is no longer imported by the public site and can be removed from `package.json`.
3. The legacy layer still contains off-brand colour values that `identity.css` now overrides (a cream, a champagne gold, blue-blacks, and token redefinitions under `.atlas-page`). Deleting them at the source would shrink the CSS; do it with before and after screenshots.
4. The 3D viewer and the planner map were not restyled beyond type and contrast.
5. A few form controls still fall back to Arial or a monospace face instead of Manrope.

## Editorial refinement — 11 November 2026

The latest homepage uses sentence-case Manrope headlines, image-led services, a flat header, and restrained gold actions. Orange Air informed spacing and hierarchy; all assets and copy remain A-JET’s. The slow studio film remains full-bleed on desktop. On phones the complete video frame sits above the copy in normal flow, so long text and buttons cannot overlap or clip. New visual rules belong in `identity.css`.
