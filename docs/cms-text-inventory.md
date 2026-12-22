# Public text inventory

Every user-visible string on the public pages (`app/[locale]/**` and the components they render), where it lives, and whether staff can change it on the admin **Text** screen. Last reviewed during the live-editor rollout.

## How editable text works

- `lib/cms-fields.ts` lists the 162 editable fields (December 2026). Each has a key, a page group, an admin label (translated in `lib/admin-dictionary.ts`) and a Mongolian and English default.
- The defaults are not written in `cms-fields.ts`; it reads them from the dictionaries: `lib/i18n.ts` (most strings, including everything moved out of JSX), `lib/journey.ts` (services, cabin, missions), `lib/experiences.ts` (lounges, careers) `lib/lake-tour.ts` and `lib/communication.ts`.
- Pages call `getSiteText(locale)` (`lib/content.ts`) and render `cms.<key>`: the `site_copy` override for that locale if one is saved and not blank, otherwise the default. Without a database every field shows its default, so the site looks exactly as before.
- Client components (header, cabin, gallery, lake tour, planner) receive only the keys they render, via `pickText()`.
- `tests/cms-fields-used.test.mjs` fails if any field is not read as `cms.<key>` by a file reachable from a public page.

## All other text

Every other string the public site shows is editable too, under **All other text** at the bottom of the Text screen (December 2026), grouped by where it shows (booking bar, request forms, menus and small text, privacy policy, planner, …). Search finds a string by the words seen on the site.

- Built-in dictionaries register themselves with `registerUiText(id, dictionary)` (`lib/ui-text-registry.ts`): `lib/i18n.ts`, `lib/ui-text.ts`, `lib/home-copy.ts`, `lib/section-copy.ts`, `lib/journey.ts`, `lib/experiences.ts`, `lib/lake-tour.ts`, `lib/shop-types.ts`, `lib/work-text.ts`, `lib/privacy.ts`, `lib/safety-maintenance.ts`, `lib/communication.ts`, `lib/planner.ts`, `lib/charter-services.ts`, `lib/company-stats.ts`, `lib/partners.ts`, `lib/place-photos.ts`, `lib/flight-locations.ts` (night note) and every file in `lib/text/` (the wording of the client components: booking bar, request page, pickers, forms, offer page, planner and map, and `page-text.ts` for menus, labels and notes that used to sit in the markup).
- Each string gets a key `ui` + dictionary id + path, e.g. `uiQuickBookPassengers`; overrides are `site_copy` rows like the named fields. `lib/ui-text-catalog.ts` lists them for the admin and the API, leaving out strings that are already a named field above (same Mongolian and English default) and things that are not wording (links, codes, numbers).
- Saved wording is written into the dictionaries in place: on the server by `getSiteText()`, in the browser by `components/UiTextScope.tsx` in the public layout. A blank or removed value brings the default back.
- `{n}`, `{max}`, `{seats}`, `{label}` in a string are filled in by the page; keep them when editing.
- The home weather section's heading, source-link label and accessible map title are registered from `lib/text/page-text.ts`; its safety disclaimer reuses the destination-weather text in `lib/i18n.ts`.
- `tests/ui-text.test.mjs` checks the keys (unique, letters and digits, never a named field's key), saving and resetting, placeholders, and that the public components keep their Mongolian wording in dictionaries.

The live editor also binds published database names in place: service titles, aircraft names, destination names, and published planner/helipad place names. It stages these alongside text edits, includes them in review and undo, and saves only the selected locale (aircraft names are shared). The save uses the same database record as the corresponding admin screen; it does not overwrite coordinates, photos, visibility, or other record fields. Public raster images without a declared slot are assigned a stable live-editor photo slot by asset path and saved to `media_slots`; identical source files share that slot.

Legal and safety wording (privacy policy, safety points, certificates, operations note) is editable here as well: change it only after the same review as before.

## Still not editable

| What | Where | Why |
| --- | --- | --- |
| Sentences built in code around a number or name (for example "Total for 8 people" counts built by functions, the trip summary lines) | dictionary functions in `lib/text/*`, `lib/i18n.ts` | The wording is code. Strings with `{n}`-style gaps are editable. |
| Place names: aimags, soums, districts, resorts, countries, route stops | `lib/mongolia-locations.ts`, `lib/flight-locations.ts`, `lib/route-data.ts` | Location data. |
| Full aircraft, destination, service, and helipad records (descriptions, coordinates, specifications, visibility, ordering, and photos) | their admin screens | Only the displayed names are currently bound in the live editor; use the relevant admin tab for the rest. |
| News posts, shop products, named routes, lake-tour stops, prices | their admin screens | Database content beyond the live editor's supported name fields. |
| Mongolian date format ("2026 оны 12-р сарын 10") | `lib/format.ts`, `components/booking/RequestForm.tsx` | Grammar around numbers; the weekday names are editable. |
| Brand marks ("A-JET", "AIRBUS EC145"), the language switch's "МН" / "EN" | various | Brand and language names. |
| Admin screens | `lib/admin-dictionary.ts` | Staff interface, not the public site. |

## Editable fields by page

Generated from `lib/cms-fields.ts`. "Default lives in" is the file under `lib/` holding the built-in text; ⏎ marks a line break.

### Home page (18, plus the 5 company-statistics fields below)

Company statistics (`fact1Value`, `fact2Value`, `fact3Value`/`fact3Label`, `fact4Value`): the figures in the statistics band under the booking form (`lib/company-stats.ts`, which fixes the captions of facts 1, 2 and 4). Facts 1, 2 and 4 default to the client's figures (25+ years, 2 helicopters, 10,000+ flight hours); fact 3 (flight record) is blank. A figure shows only when filled in. The older home sections (experiences, facts band, why us, journeys, six services, landing sites) and their 70 fields were removed in December 2026.

Shown on: `/` — `app/[locale]/page.tsx`, `components/home/*` (design of December 2026: `HomeSections.tsx`, `AircraftBand.tsx`)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `homeTitle` | Opening · Heading | The safe choice in the air | i18n.ts |
| `homeIntro` | Opening · Introduction | Explore Mongolia by helicopter. Private flights for business and leisure, planned around your route and schedule. | i18n.ts |
| `heroCta` | Opening · Button | Request a quote (the hero booking bar's button) | i18n.ts |
| `homeLakeTitle` | Khagiin Khar Lake tour · Heading | Khagiin Khar Lake Charter | section-copy.ts |
| `homeLakeBody` | Khagiin Khar Lake tour · Text | Lift off from Ulaanbaatar, pass the Yestiin hot springs and the Minj River area, and land beside Khagiin Khar, a lake among the mountains. | section-copy.ts |

### Services (4)

Shown on: `/` (Services section) and every service page — `CharterSection`, `CharterServicePage`

The eight services themselves (name, short line, text, photo or film, gallery, facts, lists, page text, order, shown or hidden) are edited on the admin **Services** screen (`charter_services`, migration 0037), not here. The older `/services` overview and its four pages were retired in December 2026; their fields are retired keys.

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `charterSectionTitle` | Our services · Heading | Six ways we take you flying. | charter-services.ts |
| `charterGroupPrivate` | Our services · Name 1 | Private Charter & Experiences | charter-services.ts |
| `charterGroupBusiness` | Our services · Name 2 | Business & Transportation | charter-services.ts |
| `charterGroupSpecialized` | Our services · Name 3 | Specialized Aviation | charter-services.ts |

### Individual service pages (4)

Shown on: `/services/<id>` — `components/sections/CharterServicePage.tsx`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `servicePageBook` | All service pages · Button | Book now | charter-services.ts |
| `servicePageFacts` | All service pages · Subheading | At a glance | charter-services.ts |
| `servicePagePhotos` | Photo gallery · Subheading | Photos | charter-services.ts |
| `servicePageMore` | Services · Subheading | Other services | charter-services.ts |

### Fleet (25)

Shown on: `/fleet` — `fleet/page.tsx`, `AircraftGallery`, `PassengerGuide`; the home page EC145 slideshow (`FleetShowcase`)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `fleetKicker` | Page introduction · Eyebrow | The fleet | i18n.ts |
| `fleetTitle` | Page introduction · Heading | Your journey. The right aircraft. | i18n.ts |
| `fleetIntro` | Page introduction · Introduction | Explore the aircraft, then tell us about your route, passengers and luggage. Our team will confirm the right aircraft and availability for your journey. | i18n.ts |
| `fleetBookButton` | Aircraft · Button | Book now | i18n.ts |
| `fleetEnginesLabel` | Aircraft · Caption 1 | Engines | section-copy.ts |
| `fleetSeatsLabel` | Aircraft · Caption 2 | Passenger seats | section-copy.ts |
| `fleetCountValue` | Aircraft · Heading 3 | 2 | section-copy.ts |
| `fleetCountLabel` | Aircraft · Caption 3 | Helicopters in the fleet | section-copy.ts |
| `fleetRangeLabel` | Aircraft · Caption 4 | Range | section-copy.ts |
| `fleetCruiseLabel` | Aircraft · Caption 5 | Cruise speed | section-copy.ts |
| `fleetPayloadLabel` | Aircraft · Caption 6 | Payload | section-copy.ts |
| `fleetNoPhoto` | Aircraft · Caption | Photography to be supplied | i18n.ts |
| `fleetEmpty` | Aircraft · Note | Fleet details are coming soon. | i18n.ts |
| `fleetGalleryKicker` | Photo gallery · Eyebrow | A CLOSER LOOK | i18n.ts |
| `fleetGalleryTitle` | Photo gallery · Heading | Every detail, considered. | i18n.ts |
| `fleetGalleryHint` | Photo gallery · Note | Select a photograph to explore. | i18n.ts |
| `guideKicker` | Before you fly · Eyebrow | BEFORE YOU FLY | i18n.ts |
| `guideTitle` | Before you fly · Heading | A little preparation. ⏎ A more effortless journey. | i18n.ts |
| `guideLink` | Before you fly · Link | Our approach to flight preparation | i18n.ts |
| `guide1Question` | Tip 1 · Question | Tell us about your luggage | i18n.ts |
| `guide1Answer` | Tip 1 · Answer | Share the number and size of bags and any specialist equipment. Allowances are confirmed for your party and route. | i18n.ts |
| `guide2Question` | Tip 2 · Question | Make the journey personal | i18n.ts |
| `guide2Answer` | Tip 2 · Answer | Discuss children travelling, mobility assistance and catering preferences with the team in advance. You do not need to include sensitive details in your first enquiry. | i18n.ts |
| `guide3Question` | Tip 3 · Question | Leave room for the conditions | i18n.ts |
| `guide3Answer` | Tip 3 · Answer | Weather, landing arrangements and aircraft readiness affect the final plan. Our team confirms your meeting time and location. | i18n.ts |

### About (4)

Shown on: `/about`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `aboutTitle` | Heading | About Us | i18n.ts |
| `aboutIntro` | Introduction | A-JET has 25 years of experience providing helicopter services in Mongolia. We plan business and leisure flights around our passengers’ schedules and travel needs. | i18n.ts |
| `aboutBody` | Text | Before each flight, our team reviews the route, landing arrangements, aircraft and crew readiness. We agree your itinerary, additional services and written quote with you in advance, then take care of the flight preparations. | i18n.ts |

### Safety (4)

Shown on: `/safety`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `safetyKicker` | Eyebrow | Safety & performance | i18n.ts |
| `safetyTitle` | Heading | Before every flight. | i18n.ts |
| `safetyIntro` | Introduction | Peace of mind starts with preparation. Weather, aircraft readiness and the landing site are reviewed before a flight is confirmed. Ask our team about the operational details for your journey. | i18n.ts |
| `safetySubhead` | Subheading | Before every flight | i18n.ts |

### Frequently asked questions (10)

Shown on: `/faq` (and FAQ JSON-LD)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `faqKicker` | Eyebrow | Questions | i18n.ts |
| `faqTitle` | Heading | Planning your journey | i18n.ts |
| `faq1Question` | Question 1 · Question | Can I arrange more than a flight? | i18n.ts |
| `faq1Answer` | Question 1 · Answer | Yes. Request Sparrow catering, photography or video, and arrival or departure transfers in the same enquiry. Availability and scope are confirmed separately. | i18n.ts |
| `faq2Question` | Question 2 · Question | How many passengers can travel? | i18n.ts |
| `faq2Answer` | Question 2 · Answer | The EC145 cabin can accommodate up to eight passengers. The final number and baggage allowance depend on configuration, route, loading and operational conditions. | i18n.ts |
| `faq3Question` | Question 3 · Question | Can I enquire during winter? | i18n.ts |
| `faq3Answer` | Question 3 · Answer | Yes. Requests can be sent online at any time. Winter maintenance, crew training, weather and the seasonal schedule may affect availability; our team will confirm your dates. | i18n.ts |
| `faq4Question` | Question 4 · Question | Does an online request confirm my flight? | i18n.ts |
| `faq4Answer` | Question 4 · Answer | No. A-JET reviews your itinerary and sends availability, service details and a written quotation. A booking is confirmed separately with the team. | i18n.ts |

### Helipads (4)

Shown on: `/helipads`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `padsKicker` | Eyebrow | Landing sites | i18n.ts |
| `padsTitle` | Heading | Where we can set you down in Ulaanbaatar. | i18n.ts |
| `padsIntro` | Introduction | Choose the landing point closest to your destination. Landing permission and availability will be confirmed by our flight team. | i18n.ts |
| `padsNote` | Note | You can also request flights to locations outside the city. Our team will review landing conditions, permissions and whether an additional site survey is needed. | i18n.ts |

### Tour itineraries (7)

Shown on: `/estimate`, `/helipads` — `LakeTour`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `destKicker` | Page introduction · Eyebrow | Destinations | i18n.ts |
| `destIntro` | Page introduction · Introduction | Send us your proposed route. Our team will review the distance, landing sites, refuelling needs and permissions before suggesting an itinerary. | i18n.ts |
| `destTitle` | Page introduction · Subheading | Explore Mongolia by helicopter. | i18n.ts |
| `lakeTitle` | Khagiin Khar Lake tour · Heading | Khagiin Khar Lake helicopter tour | lake-tour.ts |
| `lakeLegend` | Khagiin Khar Lake tour · Subheading | Choose your route | i18n.ts |
| `lakeNotice` | Khagiin Khar Lake tour · Note | Please confirm your booking 2–3 days before the tour begins. | lake-tour.ts |
| `lakeCta` | Khagiin Khar Lake tour · Button | Enquire about this route | i18n.ts |

### Lounge section (4)

Shown on: the Lounge page (`/{locale}/lounge`, footer link; `/lounges` redirects there)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `loungeTitle` | Heading | A place to relax before your flight. | experiences.ts |
| `loungeBadge` | Opening · Caption | Coming soon | cms-fields.ts |
| `loungeStatus` | Status label | Planned for 2027 | experiences.ts |
| `loungeImage1` | Image 1 · Caption | A space to unwind | experiences.ts |

### Work With Us (19)

Shown on: `/work` (`/careers` redirects there) — `WorkSection`, `BusinessInquiryForm` (investor note)

The forms' own labels stay in `lib/work-text.ts` and `lib/experiences.ts`.

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `workTitle` | Page introduction · Heading | Work With Us | work-text.ts |
| `workIntro` | Page introduction · Introduction | One place for job seekers, partner organisations and investors. | work-text.ts |
| `workSeekersTitle` | Job seekers · Heading | For Job Seekers | work-text.ts |
| `workSeekersIntro` | Job seekers · Introduction | See the open positions and send your details. | work-text.ts |
| `workSeekersOpen` | Job seekers · Button | See open positions | work-text.ts |
| `workSeekersText` | Job seekers · Text | The A-JET team brings together pilots, engineers and maintenance technicians, flight operations and passenger service staff. We look for people who put safety first and want to grow in their profession. | work-text.ts |
| `workPartnersTitle` | Partners · Heading | For Partners | work-text.ts |
| `workPartnersIntro` | Partners · Introduction | Tell us about your organisation and how we could work together. | work-text.ts |
| `workPartnersOpen` | Partners · Button | Send a proposal | work-text.ts |
| `workPartnersHeading` | Partners · Subheading | Partnerships | work-text.ts |
| `workPartnersText` | Partners · Text | We are open to working with travel companies, hotels and resorts, hospitals, event organisers and other organisations. Our team reviews every proposal and will get back to you. | work-text.ts |
| `workInvestorsTitle` | Investors · Heading | For Investors | work-text.ts |
| `workInvestorsIntro` | Investors · Introduction | Tell us about your interest. Your enquiry is handled in confidence. | work-text.ts |
| `workInvestorsOpen` | Investors · Button | Get in touch | work-text.ts |
| `workInvestorsNote` | Investors · Note | This is a first introduction. No terms or figures are published here; we will contact you directly. | work-text.ts |
| `workInvestorsHeading` | Investors · Subheading | Investment | work-text.ts |
| `workInvestorsText` | Investors · Text | A-JET is building helicopter charter, medical transport and travel services in Mongolia. We welcome a conversation with investors who would like to grow with us. | work-text.ts |
| `careerOpenPositions` | Subheading | Open positions | |
| `careerNoPositions` | Text | New roles will be published here as recruitment opens. In the meantime, you can register your interest for future opportunities. | |

### Journey planner (1)

Shown on: `/estimate` — `FlightPlanner`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `plannerTitle` | Heading | Where will we ⏎ take you? | i18n.ts |

### Request page (8)

Shown on: `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `requestsTitle` | Requests & quotation · Eyebrow | Tell us when you would like to travel. | |
| `requestsBody` | Requests & quotation · Note | You can send a request online at any time. Actual flight availability depends on the operating schedule, crew, maintenance and weather; a request is not a confirmed booking. | |
| `quoteTitle` | Heading | Service request | i18n.ts |
| `heroPhone` | Phone number label | Speak to us | i18n.ts |
| `quoteReplyTime` | Note | We reply within 2 working hours, by the phone or email you gave us. (shown before sending and after) | i18n.ts |

### Blog (3)

Shown on: `/blog`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `blogPageTitle` | Page introduction · Heading | Blog | section-copy.ts |
| `blogPageIntro` | Page introduction · Introduction | News about A-Jet's flights, journeys and new services. | section-copy.ts |

### Merch shop (7)

Shown on: `/shop`, the Lounge page, the cart — `shop/page.tsx`, `ShopSection`, `CartView`

Products (photo, price, stock, options, order, shown or hidden) are edited on the admin **Shop** screen. Cart and product-page labels stay in `lib/shop-types.ts`.

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `shopKicker` | Page introduction · Eyebrow | A-Jet Lounge | shop-types.ts |
| `shopTitle` | Page introduction · Heading | Merch | shop-types.ts |
| `shopIntro` | Page introduction · Introduction | Keep a little of the sky with you. Caps and keepsakes, made with the same care as our flights. Call our team to order. | shop-types.ts |
| `shopBuyButton` | Merch on the Lounge page · Button | Shop the merch | shop-types.ts |
| `shopCheckoutIntro` | Order request · Introduction | Leave your contact details. We will get in touch to agree the products, price and delivery. No payment is taken yet. | shop-types.ts |
| `shopSuccessTitle` | Order request · Heading | We have received your order request | shop-types.ts |
| `shopSuccessBody` | Order request · Text | This is not a confirmed order. Our team will check availability, price and delivery, then contact you. | shop-types.ts |

### Call to action (5)

Shown on: `/fleet`, `/about`, `/safety`, `/helipads`, `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `ctaKicker` | Eyebrow | Ready when you are | i18n.ts |
| `ctaTitle` | Heading | Tell us where you'd like to go. | i18n.ts |
| `ctaSub` | Text | Share your route, dates and service preferences. Our team will review availability and return a written quotation, including any catering, photography and ground arrangements. | i18n.ts |
| `ctaButton` | Button | Request a quote | i18n.ts |
| `moreLink` | Shared · Link | View all | i18n.ts |

### Menu (9)

Shown on: every page — `SiteHeader`, `SiteFooter` (`navServices` is the header's Services link)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `navEstimate` | Link 1 | Plan your journey | i18n.ts |
| `navFleet` | Link 2 | Fleet | i18n.ts |
| `navServices` | Link 3 | Services | i18n.ts |
| `navLounges` | Link 6 | Lounge | experiences.ts |
| `navSafety` | Link 8 | Safety | i18n.ts |
| `navAbout` | Link 9 | About | i18n.ts |
| `navHelipads` | Link 10 | Helipads | i18n.ts |
| `navQuote` | Button | Request a quote | i18n.ts |

### Footer & contact (8)

Shown on: every page — `SiteFooter`, `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `footerExplore` | Links · Subheading 1 | Explore | i18n.ts |
| `footerCompany` | Links · Subheading 2 | Company | i18n.ts |
| `footerFaqLink` | Links · Link 1 | Frequently asked questions | i18n.ts |
| `footerPrivacyLink` | Links · Link 2 | Your information | i18n.ts |
| `footerContactHeading` | Contact · Subheading | Contact | i18n.ts |
| `footerAddress` | Contact · Address | Ulaanbaatar, Mongolia | i18n.ts |
| `contactPhone` | Contact · Phone | +976 7272 5598, +976 7272 5499 | Several numbers: separate with commas |
| `contactEmail` | Contact · Email |  | — |

### Search engines (1)

Shown on: `<meta name="description">`, Open Graph fallback — `layout.tsx`, `lib/seo.ts`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `siteTitle` | Heading | Private Helicopter Charter in Mongolia (default browser and search title, after "Ajet —") | i18n.ts |
| `siteDescription` | Description | Private helicopter charter in Mongolia, VIP catering with Sparrow, photography and video. Personal travel arrangements, confirmed by the A-JET team. | i18n.ts |
| `smsRequestReceived`, `smsClientApproved`, `smsClientDeclined`, `smsFlightConfirmed`, `smsShopOrder`, `smsPartnerInquiry`, `smsInvestorInquiry` | Staff alerts (SMS) · one text per event | e.g. "A-JET: New request {id}. {name} {phone}, {date}." | notification-templates.ts (sent by the server; not shown on any page) |
