# Public text inventory

Every user-visible string on the public pages (`app/[locale]/**` and the components they render), where it lives, and whether staff can change it on the admin **Text** screen. Last reviewed 16 November 2026 (branch `feat/figma-design`).

## How editable text works

- `lib/cms-fields.ts` lists the 214 editable fields. Each has a key, a page group, an admin label (translated in `lib/admin-dictionary.ts`) and a Mongolian and English default.
- The defaults are not written in `cms-fields.ts`; it reads them from the dictionaries: `lib/i18n.ts` (most strings, including everything moved out of JSX), `lib/journey.ts` (services, cabin, missions), `lib/experiences.ts` (Airport Express, lounges, careers) `lib/lake-tour.ts` and `lib/communication.ts`.
- Pages call `getSiteText(locale)` (`lib/content.ts`) and render `cms.<key>`: the `site_copy` override for that locale if one is saved and not blank, otherwise the default. Without a database every field shows its default, so the site looks exactly as before.
- Client components (header, cabin, gallery, lake tour, airport express, planner) receive only the keys they render, via `pickText()`.
- `tests/cms-fields-used.test.mjs` fails if any field is not read as `cms.<key>` by a file reachable from a public page.

## Not editable on the Text screen

| What | Where | Why |
| --- | --- | --- |
| Privacy page (all text) | `app/[locale]/privacy/page.tsx` | Legal text. Change it in code after review. |
| Copyright line, "Privacy · Terms of service" footer label | `lib/i18n.ts` `foot.rights`, `foot.legal` | Legal text. |
| Request form: step titles, field labels, placeholders, validation and error messages, summary labels, extras checkboxes | `components/QuoteForm.tsx`, `lib/i18n.ts` `form.*`, `lib/journey.ts` `serviceLabel`, `extrasLabel`, `extrasNote`, extras names | Form labels and validation. (The three service names in the form's service menu do follow the edited names.) |
| Careers interest form | `components/CareerInterestForm.tsx`, `lib/experiences.ts` (`name`, `email`, `areas`, `consent`, `privacy`, `submit`, …) | Form labels and consent wording. |
| Journey planner controls, map labels, distance and review dialog text | `components/FlightPlanner.tsx`, `lib/planner.ts` `plannerCopy` | Tool controls and form labels. Only the planner heading and the lake-tour link are editable. |
| Airport Express direction toggles, landing-site picker label, site names, "13–15 minutes" and its label | `components/AirportExpress.tsx`, `lib/experiences.ts` | Form controls; flight time is an operational figure; site names are location data. |
| Safety checklist (six points, also on `/quote`), certificate cards (AOC, AMO, crew, insurance), "When we don't fly" section, operating credentials and their note | `lib/i18n.ts` `safety.points`, `safety.certs`, `safety.noFly`, `credentials.*` | Safety claims and credentials must stay verified. The old `credential1–4` fields were removed for this reason. |
| Footer operations note "Every flight is confirmed after a pilot and operations check." (footer, `/quote`) | `lib/i18n.ts` `foot.note` | Safety claim. The old `footerNote` field was removed for this reason. |
| Weather, coordinate and sample-data notes on destinations; "Coordinate source" | `lib/i18n.ts` `dest.disclaimer`, `wx*`, `coordinates*`, `locationDisclaimer`, `sample` | Operational/verification disclaimers tied to data checks. |
| Aircraft names, descriptions, specs, spec labels (Seats, Cruise km/h, Range, Payload), "verified" and "specifications pending" notes; home aircraft fallback sentence; "AIRBUS EC145" | `fleet/page.tsx`, `app/[locale]/page.tsx`, `lib/i18n.ts` `fleet.*` | Data from the Aircraft screen and labels for verified figures. |
| Cabin facts "Up to 8 / 2" and their labels | `lib/journey.ts` `seats`, `engines` | Aircraft specification from the client summary; must stay verified. |
| Destination names, descriptions, "Flight time · To be confirmed" | `destinations/page.tsx`, Destinations screen | Database content and its labels. |
| Helipad cards (names, roles, descriptions, coordinates) and the facts on `/about` | `lib/i18n.ts` `pads.items`, `about.facts` | Location, facility and partner claims that need verification (see the client brief). |
| Lake tour price, "Total for 8 people", "Per person…", route stop names | `components/LakeTour.tsx`, `lib/lake-tour.ts` | Prices and route data. |
| Flight statistics number and "km flown since {year}" | `components/KmFlownStat.tsx` | Number computed from the database. |
| Labels that mark imagery as studio renders or concepts: gallery captions, "A-JET studio visualisation", "Brand design concept · not an operational facility", experiences imagery note | `AircraftGallery`, `ServiceCollection`, `lib/experiences.ts` `concept`, `ExperienceCollection` | The brief requires these to stay clearly labelled. |
| Image alt text | pages and components | Belongs with the image (Photos/Aircraft/Destinations screens or code). |
| 3D studio viewer controls, film play/pause, menu open/close, skip link, aria labels, "Back to top", "Additional photography:" credit line | `AircraftPortrait`, `SiteHeader`, `layout.tsx`, `SiteFooter` | Interface controls and accessibility labels. |
| Quote response page, error page | `components/QuoteResponse.tsx`, `app/[locale]/error.tsx` | Transactional and system messages. |
| Sections removed in the November 2026 simplification: home route cards, the home three-step section, services missions, the fleet cabin section, the tours heading and experience cards, the header Explore menu, duplicate footer tours link, and the planner lake-tour shortcut | — | Removed for a simpler site; their 46 Text fields are retired; 11 more home fields were retired when the Figma home design replaced the old home sections (listed in `tests/cms-fields-used.test.mjs`). Saved values stay in `site_copy` but are not shown. |
| Brand name and logo text ("A-JET AVIATION" eyebrow on the lake tour, "A-JET / JOURNEY PLANNER") | various | Brand marks. |

## Editable fields by page

Generated from `lib/cms-fields.ts`. "Default lives in" is the file under `lib/` holding the built-in text; ⏎ marks a line break.

### Home page (61, plus the 17 facts-band fields below)

Facts band (`homeFactsLabel`, `fact1Value`/`fact1Label` … `fact8Value`/`fact8Label`): facts 1–4 default to the client's figures (25+ years, 2 twin-engine helicopters, 100% flight record, 2,500+ flight hours), which also feed the company statistics; facts 5–8 are blank. A fact shows on the home page only when both its number and caption are filled in on the Text screen; with none filled in the band does not appear. It is one of the arrangeable home sections.

Shown on: `/` — `app/[locale]/page.tsx`, `components/home/*` (Figma home design)

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `commKicker` | Experiences · Eyebrow | TRAVEL YOUR WAY | communication.ts |
| `commTitle` | Experiences · Heading | A flight to suit your plans. | communication.ts |
| `commIntro` | Experiences · Introduction | Travel for work, spend time with family or welcome guests to Mongolia. Tell us where you need to be and we will help plan the journey. | communication.ts |
| `commExecutiveTitle` | Experiences · Heading | Business travel | communication.ts |
| `commExecutiveBody` | Experiences · Text | Plan flights for meetings and remote site visits. We will review your schedule, route and ground transfer needs. | communication.ts |
| `commExecutiveLink` | Experiences · Link | Plan business travel | communication.ts |
| `commLeisureTitle` | Experiences · Heading | Private journeys | communication.ts |
| `commLeisureBody` | Experiences · Text | See Mongolia from the air with family or friends. Choose a scenic flight or discuss a longer itinerary with our team. | communication.ts |
| `commLeisureLink` | Experiences · Link | Plan a private journey | communication.ts |
| `commPartnerTitle` | Experiences · Heading | Travel partners | communication.ts |
| `commPartnerBody` | Experiences · Text | Arrange helicopter travel for your guests. We work with hotels, tour operators and organizations to coordinate flights with their itineraries. | communication.ts |
| `commPartnerLink` | Experiences · Link | Discuss a partnership | communication.ts |
| `commSignatureKicker` | Experiences · Eyebrow | JOURNEY IDEAS | communication.ts |
| `commSignatureTitle` | Experiences · Heading | See more. Celebrate together. | communication.ts |
| `commSignatureIntro` | Experiences · Introduction | Use these ideas as a starting point. We will confirm the route, available services and price in a written proposal. | communication.ts |
| `commEscapeTitle` | Experiences · Heading | A day in nature | communication.ts |
| `commEscapeBody` | Experiences · Text | Fly over mountains and rivers, or plan a stop in the countryside. Ask us about picnic arrangements and places to stay along your route. | communication.ts |
| `commCelebrationTitle` | Experiences · Heading | A flight for a special occasion | communication.ts |
| `commCelebrationBody` | Experiences · Text | Mark a wedding, anniversary or family celebration with a helicopter flight. Photography, catering and ground transfers can be discussed as part of your plans. | communication.ts |
| `commSignatureLink` | Experiences · Link | Enquire about this journey | communication.ts |
| `commCareKicker` | Experiences · Eyebrow | HOW TO BOOK | communication.ts |
| `commCareTitle` | Experiences · Heading | From your first enquiry to a confirmed flight. | communication.ts |
| `commCare1Title` | Experiences · Heading | Send your plans | communication.ts |
| `commCare1Body` | Experiences · Text | Tell us your route, preferred dates, passenger numbers and any additional services you need. | communication.ts |
| `commCare2Title` | Experiences · Heading | Review your quote | communication.ts |
| `commCare2Body` | Experiences · Text | Our team will review your request and send a written itinerary, service details, price and booking terms. | communication.ts |
| `commCare3Title` | Experiences · Heading | Confirm your booking | communication.ts |
| `commCare3Body` | Experiences · Text | We will agree the details with you and complete the aircraft, crew, weather and landing checks before confirming the flight. | communication.ts |
| `commCareLink` | Experiences · Link | Read about flight safety | communication.ts |
| `commClosingTitle` | Experiences · Heading | Where would you like to fly? | communication.ts |
| `commClosingBody` | Experiences · Text | Send us your travel plans. Our team will review your request and prepare a written quote. | communication.ts |
| `commClosingLink` | Experiences · Link | Request a quote | communication.ts |
| `homeTitle` | Opening · Heading | Your journey. ⏎ In trusted hands. | i18n.ts |
| `homeIntro` | Opening · Introduction | Explore Mongolia by helicopter. Private flights for business and leisure, planned around your route and schedule. | i18n.ts |
| `heroCta` | Opening · Button | Request a quote | i18n.ts |
| `homeAircraftBook` | Aircraft · Button | Enquire about a flight | i18n.ts |
| `homeWhyTitle` | Why choose us · Heading | Why choose us? | i18n.ts |
| `homeWhy1Title` | Reason 1 · Heading | 25 years of experience | i18n.ts |
| `homeWhy1Text` | Reason 1 · Text | Twenty-five years of helicopter travel in Mongolia's skies. | i18n.ts |
| `homeWhy2Title` | Reason 2 · Heading | Experienced crew | i18n.ts |
| `homeWhy2Text` | Reason 2 · Text | Every flight is confirmed after a pilot and operations check. | i18n.ts |
| `homeWhy3Title` | Reason 3 · Heading | Personal care | i18n.ts |
| `homeWhy3Text` | Reason 3 · Text | Your time, your privacy and your comfort come first. | i18n.ts |
| `homeEditorialTitle` | Experiences · Heading | The rest of your journey, arranged. | i18n.ts |
| `homeEditorialBody` | Experiences · Text | Need ground transfers, catering or photography? Our team can coordinate these services with your flight and itinerary. | i18n.ts |
| `homeEditorialButton` | Experiences · Button | Explore our services | i18n.ts |
| `homeJourneysTitle` | Journeys · Heading | Choose your next journey. | i18n.ts |
| `homeJourney1Title` | Journey card 1 · Heading | Airport to city | i18n.ts |
| `homeJourney1Text` | Journey card 1 · Text | Request a helicopter transfer between Chinggis Khaan International Airport and Ulaanbaatar. | i18n.ts |
| `homeJourney2Title` | Journey card 2 · Heading | Capture the journey | i18n.ts |
| `homeJourney2Text` | Journey card 2 · Text | Arrange photography or video for your trip, celebration or dedicated shoot. | i18n.ts |
| `homeJourney3Title` | Journey card 3 · Heading | Khagiin Khar Lake | i18n.ts |
| `homeJourney3Text` | Journey card 3 · Text | Explore the helicopter tour itinerary, package price and booking terms. | i18n.ts |
| `homeJourneyLink` | Journeys · Link | Discover more | i18n.ts |
| `homeWaysTitle` | Six services · Heading | Flights and additional services. | i18n.ts |
| `homeWaysIntro` | Six services · Introduction | Arrange your flight, catering, photography and ground transfers with one team. | i18n.ts |
| `homeWaysTransfersBody` | Six services · Text 4 | Plan airport arrivals and onward ground transfers with our team. | i18n.ts |
| `homeWaysExpressBody` | Six services · Text 5 | A direct helicopter connection between Chinggis Khaan International Airport and Ulaanbaatar. | i18n.ts |
| `homeWaysLakeBody` | Six services · Text 6 | A set helicopter itinerary to Khagiin Khar Lake, with a published package price. | i18n.ts |
| `homeSitesTitle` | Landing sites · Heading | Places to explore. | i18n.ts |
| `homeSitesIntro` | Landing sites · Introduction | Choose your destination. Our team will review the route and landing conditions, then confirm whether the flight can be arranged. | i18n.ts |

### Three steps (9)

Shown on: `/services/*` — `components/JourneyProcess.tsx`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `processKicker` | Eyebrow | FROM FIRST THOUGHT TO TAKEOFF | i18n.ts |
| `processTitle` | Heading | Considered at every step. | i18n.ts |
| `processLink` | Link | Begin your journey | i18n.ts |
| `processStep1Title` | Step 1 · Heading | Start with an idea. | i18n.ts |
| `processStep1Body` | Step 1 · Text | Share your destination, preferred date, travelling party and the details that matter to you. | i18n.ts |
| `processStep2Title` | Step 2 · Heading | Let us shape the details. | i18n.ts |
| `processStep2Body` | Step 2 · Text | Our team reviews the route, landing arrangements, availability and requested services before preparing a written proposal. | i18n.ts |
| `processStep3Title` | Step 3 · Heading | Make it your journey. | i18n.ts |
| `processStep3Body` | Step 3 · Text | Once the plan and terms are agreed, receive your meeting arrangements and final itinerary. | i18n.ts |

### Services (22)

Shown on: `/services`, cards on `/`, request form — `services/page.tsx`, `ServiceCollection`, `GroundCare`, `lib/service-text.ts`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `servicesPageKicker` | Page introduction · Eyebrow | A-JET SERVICES | journey.ts |
| `servicesPageTitle` | Page introduction · Heading | Flights and the services to go with them. | journey.ts |
| `servicesPageIntro` | Page introduction · Introduction | Book a private helicopter flight and ask us about catering, photography and ground transfers. We will confirm the available services and costs for your trip. | journey.ts |
| `serviceCharterName` | Helicopter charter · Name | Helicopter charter | journey.ts |
| `serviceCharterBody` | Helicopter charter · Text | Private helicopter flights for business trips, scenic travel and special occasions. Send us your route, dates and passenger numbers for a tailored quote. | journey.ts |
| `serviceCharterDetail` | Helicopter charter · Detailed description | Travel with your group aboard the EC145. Tell us your departure point, destination, luggage requirements and any onward travel plans. We will review aircraft availability, landing sites and refuelling needs before confirming the flight. | journey.ts |
| `serviceCateringName` | VIP catering · Name | Catering with Sparrow | journey.ts |
| `serviceCateringBody` | VIP catering · Text | Arrange food and refreshments for your trip or event through our catering partner, Sparrow. Discuss your menu, guest numbers and preferred service with our team. | journey.ts |
| `serviceCateringDetail` | VIP catering · Detailed description | Let us know where and when you need catering, how many guests are attending and any dietary requirements. We will confirm the menu, service arrangements and availability with Sparrow. | journey.ts |
| `servicePhotographyName` | Photography & video · Name | Photography & video | journey.ts |
| `servicePhotographyBody` | Photography & video · Text | Arrange photography or video for a flight, celebration or dedicated project. Tell us what you would like to capture and how you plan to use the images. | journey.ts |
| `servicePhotographyDetail` | Photography & video · Detailed description | Send us your brief, locations, dates and required photographs or footage. We will agree the crew, equipment, schedule and permissions in advance. Specialist aerial work and camera installations require a separate operational review. | journey.ts |
| `servicesServiceLink` | Services · Link | Explore the service | i18n.ts |
| `transfersKicker` | Ground transfers · Eyebrow | GROUND TRANSFERS | journey.ts |
| `transfersTitle` | Ground transfers · Heading | From your flight to your next destination. | journey.ts |
| `transfersStatus` | Ground transfers · Status label | Ground transfers · on request | journey.ts |
| `transfersBody` | Ground transfers · Text | Ask A-JET to coordinate the ground legs of your itinerary, including airport arrivals and onward transfers. A dedicated service with two A-JET branded vehicles is being developed; availability is confirmed with your request. | journey.ts |
| `transfersAction` | Ground transfers · Link 1 | Discuss ground arrangements | journey.ts |
| `requestsTitle` | Requests & quotation · Eyebrow | Tell us when you would like to travel. | journey.ts |
| `pricingTitle` | Requests & quotation · Heading | Get a quote for your plans. | journey.ts |
| `servicesCtaButton` | Requests & quotation · Button | Plan your journey | i18n.ts |
| `requestsBody` | Requests & quotation · Note | You can send a request online at any time. Actual flight availability depends on the operating schedule, crew, maintenance and weather; a request is not a confirmed booking. | journey.ts |

### Individual service pages (20)

Shown on: `/services/[service]` — `app/[locale]/services/[service]/page.tsx`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `serviceBackLink` | All service pages · Link | All services | i18n.ts |
| `serviceRequestButton` | All service pages · Button | Request this service | journey.ts |
| `serviceDetailKicker` | All service pages · Eyebrow | SHAPED AROUND YOU | i18n.ts |
| `serviceDetailTitle` | All service pages · Heading | The details make ⏎ the difference. | i18n.ts |
| `servicePlanTitle` | All service pages · Subheading | What helps us plan | i18n.ts |
| `servicePrepCharter1` | Planning list · Charter 1 · List item | Departure, destination and return plans | i18n.ts |
| `servicePrepCharter2` | Planning list · Charter 2 · List item | Party size and luggage requirements | i18n.ts |
| `servicePrepCharter3` | Planning list · Charter 3 · List item | Onward transfers and catering preferences | i18n.ts |
| `servicePrepCatering1` | Planning list · Catering 1 · List item | Service location and preferred time | i18n.ts |
| `servicePrepCatering2` | Planning list · Catering 2 · List item | Guest count and style of service | i18n.ts |
| `servicePrepCatering3` | Planning list · Catering 3 · List item | Menu preferences to discuss with the team | i18n.ts |
| `servicePrepPhotography1` | Planning list · Photography 1 · List item | Creative brief and intended use | i18n.ts |
| `servicePrepPhotography2` | Planning list · Photography 2 · List item | Locations and preferred dates | i18n.ts |
| `servicePrepPhotography3` | Planning list · Photography 3 · List item | Crew, equipment and desired deliverables | i18n.ts |
| `servicePrepTransfers1` | Planning list · Transfers 1 · List item | Pickup and drop-off locations | i18n.ts |
| `servicePrepTransfers2` | Planning list · Transfers 2 · List item | Flight schedule and guest count | i18n.ts |
| `servicePrepTransfers3` | Planning list · Transfers 3 · List item | Luggage and onward itinerary | i18n.ts |
| `servicePhotographyNote` | Photography & video · Note | Photography does not automatically include a flight. Aerial work requires separate flight and permission arrangements. | journey.ts |
| `transfersName` | Ground transfers · Heading | Arrival / departure transfers | journey.ts |
| `transfersMetaTitle` | Ground transfers · Browser tab title | Ground transfers | i18n.ts |

### Fleet (18)

Shown on: `/fleet` — `fleet/page.tsx`, `AircraftGallery`, `PassengerGuide`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `fleetKicker` | Page introduction · Eyebrow | The fleet | i18n.ts |
| `fleetTitle` | Page introduction · Heading | Your journey. The right aircraft. | i18n.ts |
| `fleetIntro` | Page introduction · Introduction | Explore the aircraft, then tell us about your route, passengers and luggage. Our team will confirm the right aircraft and availability for your journey. | i18n.ts |
| `fleetBookButton` | Aircraft · Button | Fly this aircraft | i18n.ts |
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
| `aboutKicker` | Eyebrow | About A-JET | i18n.ts |
| `aboutTitle` | Heading | 25 years of helicopter travel in Mongolia. | i18n.ts |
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
| `padsTitle` | Heading | Landing sites in Ulaanbaatar. | i18n.ts |
| `padsIntro` | Introduction | Explore landing sites in and around the city. Tell us your destination and our team will review suitable sites and landing availability. | i18n.ts |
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

### Airport Express (7)

Shown on: `/airport-express` — `AirportExpress`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `expressName` | Eyebrow | Airport Helicopter Express Service | experiences.ts |
| `expressTitle` | Heading | Fly between the airport and the city. | experiences.ts |
| `expressIntro` | Introduction | A direct helicopter connection between Chinggis Khaan International Airport and Ulaanbaatar. Choose your city landing site; our team will coordinate your transfer. | experiences.ts |
| `expressDirections` | Caption | Airport to city · City to airport | experiences.ts |
| `expressRequest` | Button | Plan this transfer | experiences.ts |
| `expressPickup` | Note 1 | The exact airport meeting point will be confirmed by our team. | experiences.ts |
| `expressFlightNote` | Note 2 | Flight time excludes ground transfers. Weather, landing permissions and aircraft availability are confirmed for each request. Pricing will be provided in your written quote. | experiences.ts |

### Lounges (9)

Shown on: `/lounges`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `loungeKicker` | Eyebrow | A-JET LOUNGE | experiences.ts |
| `loungeTitle` | Heading | A place to relax before your flight. | experiences.ts |
| `loungeIntro` | Introduction | A place to pause, prepare and feel at ease. We are planning a dedicated A-JET lounge experience for 2027. | experiences.ts |
| `loungeStatus` | Status label | Planned for 2027 | experiences.ts |
| `loungeImage1` | Image 1 · Caption | A space to unwind | experiences.ts |
| `loungeImage2` | Image 2 · Caption | Comfort, considered | experiences.ts |
| `loungeImage3` | Image 3 · Caption | Care in the details | experiences.ts |
| `loungeNote` | Note | These images come from our visual identity and illustrate the intended experience. Location, facilities and opening date will be announced once confirmed. | experiences.ts |
| `loungeLink` | Link | Plan your journey | i18n.ts |

### Careers (5)

Shown on: `/careers`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `careerKicker` | Eyebrow | CAREERS AT A-JET | experiences.ts |
| `careerTitle` | Heading | Bring your skills to our team. | experiences.ts |
| `careerIntro` | Introduction | As A-JET prepares for its next stage, including a new hangar, we would like to hear from people who bring care, skill and responsibility to aviation. | experiences.ts |
| `careerOpenPositions` | Subheading | Open positions | experiences.ts |
| `careerNoPositions` | Text | New roles will be published here as recruitment opens. In the meantime, you can register your interest for future opportunities. | experiences.ts |

### Journey planner (1)

Shown on: `/estimate` — `FlightPlanner`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `plannerTitle` | Heading | Where will we ⏎ take you? | i18n.ts |

### Request page (2)

Shown on: `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `quoteTitle` | Heading | Service request | i18n.ts |
| `heroPhone` | Phone number label | Speak to us | i18n.ts |
| `quoteReplyTime` | Note | We reply within 2 working hours, by the phone or email you gave us. (shown before sending and after) | i18n.ts |

### Call to action (5)

Shown on: `/fleet`, `/about`, `/safety`, `/helipads`, `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `ctaKicker` | Eyebrow | Ready when you are | i18n.ts |
| `ctaTitle` | Heading | Where would you like to go? | i18n.ts |
| `ctaSub` | Text | Share your route, dates and service preferences. Our team will review availability and return a written quotation, including any catering, photography and ground arrangements. | i18n.ts |
| `ctaButton` | Button | Request a quote | i18n.ts |
| `moreLink` | Shared · Link | View all | i18n.ts |

### Menu (10)

Shown on: every page — `SiteHeader`, `SiteFooter`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `navEstimate` | Link 1 | Plan your journey | i18n.ts |
| `navFleet` | Link 2 | Fleet | i18n.ts |
| `navServices` | Link 3 | Services | i18n.ts |
| `navAirportExpress` | Link 5 | Airport Express | experiences.ts |
| `navLounges` | Link 6 | Lounge | experiences.ts |
| `navCareers` | Link 7 | Careers | experiences.ts |
| `navSafety` | Link 8 | Safety | i18n.ts |
| `navAbout` | Link 9 | About | i18n.ts |
| `navHelipads` | Link 10 | Helipads | i18n.ts |
| `navQuote` | Button | Request a quote | i18n.ts |

### Footer & contact (10)

Shown on: every page — `SiteFooter`, `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `footerTagline` | Tagline | Your journey, in trusted hands. Private helicopter charter from Ulaanbaatar, Mongolia. | i18n.ts |
| `footerExplore` | Links · Subheading 1 | Explore | i18n.ts |
| `footerCompany` | Links · Subheading 2 | Company | i18n.ts |
| `footerFaqLink` | Links · Link 1 | Frequently asked questions | i18n.ts |
| `footerPrivacyLink` | Links · Link 2 | Your information | i18n.ts |
| `footerContactLink` | Links · Link 3 | Contact | i18n.ts |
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
| `smsRequestReceived`, `smsClientApproved`, `smsClientDeclined`, `smsFlightConfirmed` | Staff alerts (SMS) · one text per event | e.g. "A-JET: New request {id}. {name} {phone}, {date}." | notification-templates.ts (sent by the server; not shown on any page) |
