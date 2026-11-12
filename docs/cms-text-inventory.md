# Public text inventory

Every user-visible string on the public pages (`app/[locale]/**` and the components they render), where it lives, and whether staff can change it on the admin **Text** screen. Last reviewed 11 November 2026 (branch `feat/live-cms-text`).

## How editable text works

- `lib/cms-fields.ts` lists the 210 editable fields. Each has a key, a page group, an admin label (translated in `lib/admin-dictionary.ts`) and a Mongolian and English default.
- The defaults are not written in `cms-fields.ts`; it reads them from the dictionaries: `lib/i18n.ts` (most strings, including everything moved out of JSX), `lib/journey.ts` (services, cabin, missions), `lib/experiences.ts` (Airport Express, lounges, careers) and `lib/lake-tour.ts`.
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
| Safety checklist (six points, also on `/quote`), certificate cards, operating credentials and their note | `lib/i18n.ts` `safety.points`, `safety.certs`, `credentials.*` | Safety claims and credentials must stay verified. The old `credential1–4` fields were removed for this reason. |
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
| Brand name and logo text ("A-JET AVIATION" eyebrow on the lake tour, "A-JET / JOURNEY PLANNER") | various | Brand marks. |

## Editable fields by page

Generated from `lib/cms-fields.ts`. "Default lives in" is the file under `lib/` holding the built-in text; ⏎ marks a line break.

### Home page (27)

Shown on: `/` — `app/[locale]/page.tsx`, `KmFlownStat`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `homeKicker` | Opening · Eyebrow | A-JET AVIATION · MONGOLIA | i18n.ts |
| `homeTitle` | Opening · Heading | Mongolia, from a different altitude. | i18n.ts |
| `homeIntro` | Opening · Introduction | Your pace. Your destination. A private journey, considered around you. | i18n.ts |
| `homePrimaryCta` | Opening · Button | Plan your journey | i18n.ts |
| `homeSecondaryCta` | Opening · Link | Explore the fleet | i18n.ts |
| `homeTagline` | Opening · Tagline | PRIVATE FLIGHTS · PERSONAL SERVICE | i18n.ts |
| `homeServicesKicker` | Services · Eyebrow | ARRANGED AROUND YOU | i18n.ts |
| `homeServicesTitle` | Services · Heading | Make the journey yours. | i18n.ts |
| `homeServiceLink` | Services · Link | Explore service | i18n.ts |
| `homeRoutesKicker` | Journeys · Eyebrow | CHOOSE YOUR JOURNEY | i18n.ts |
| `homeRoutesTitle` | Journeys · Heading | Where would you like to go? | i18n.ts |
| `homeRoute1Title` | Journey card 1 · Heading | Khagiin Khar Lake | i18n.ts |
| `homeRoute1Body` | Journey card 1 · Text | Explore the itinerary, published package price and booking notice. | i18n.ts |
| `homeRoute1Link` | Journey card 1 · Link | View itinerary | i18n.ts |
| `homeRoute2Title` | Journey card 2 · Heading | Airport express | i18n.ts |
| `homeRoute2Body` | Journey card 2 · Text | Request a transfer between the airport and city landing locations. | i18n.ts |
| `homeRoute2Link` | Journey card 2 · Link | Explore transfers | i18n.ts |
| `homeRoute3Title` | Journey card 3 · Heading | Your own itinerary | i18n.ts |
| `homeRoute3Body` | Journey card 3 · Text | Choose a route, date and group size, then share your plan with our team. | i18n.ts |
| `homeRoute3Link` | Journey card 3 · Link | Open planner | i18n.ts |
| `homeStatsKicker` | Flight statistics · Eyebrow | OUR FLIGHT LOG | i18n.ts |
| `homeAircraftKicker` | Aircraft · Eyebrow | THE AIRCRAFT | i18n.ts |
| `homeAircraftLink` | Aircraft · Link | Explore the fleet | i18n.ts |
| `homeEditorialKicker` | Closing · Eyebrow | MORE THAN THE FLIGHT | i18n.ts |
| `homeEditorialTitle` | Closing · Heading | Considered around you. | i18n.ts |
| `homeEditorialBody` | Closing · Text | Share your route, schedule and any additional needs. Our team will shape a thoughtful plan around your journey. | i18n.ts |
| `heroCta` | Closing · Button | Request a quote | i18n.ts |

### Three steps (9)

Shown on: `/`, `/services/*` — `components/JourneyProcess.tsx`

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

### Services (31)

Shown on: `/services`, cards on `/`, request form — `services/page.tsx`, `ServiceCollection`, `GroundCare`, `lib/service-text.ts`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `servicesPageKicker` | Page introduction · Eyebrow | One journey. Thoughtfully arranged. | journey.ts |
| `servicesPageTitle` | Page introduction · Heading | The flight is only the beginning. | journey.ts |
| `servicesPageIntro` | Page introduction · Introduction | Private helicopter travel, VIP catering and photography, brought together around your plans. Tell us what would make the journey right for you. | journey.ts |
| `serviceCharterName` | Helicopter charter · Name | Helicopter charter | journey.ts |
| `serviceCharterBody` | Helicopter charter · Text | A private flight for business, a journey into Mongolia or a special occasion. Your route, schedule and party shape the plan. | journey.ts |
| `serviceCharterDetail` | Helicopter charter · Detailed description | Travel with your own group in the EC145 cabin. Share your itinerary, luggage and any onward arrangements; we will review the aircraft, landing sites and refuelling plan before confirming your flight. | journey.ts |
| `serviceCateringName` | VIP catering · Name | VIP catering | journey.ts |
| `serviceCateringBody` | VIP catering · Text | Catering coordinated with Sparrow, with your preferences and the occasion in mind. A thoughtful addition to the day, on the ground or around your flight. | journey.ts |
| `serviceCateringDetail` | VIP catering · Detailed description | Tell us the number of guests, timing, dietary preferences and allergies. Our team will confirm the menu, service arrangements and availability with Sparrow before you commit. | journey.ts |
| `servicePhotographyName` | Photography & video · Name | Photography & video | journey.ts |
| `servicePhotographyBody` | Photography & video · Text | Keep a record of the journey, capture an occasion or plan a dedicated shoot. Photography and video can be arranged alongside your flight. | journey.ts |
| `servicePhotographyDetail` | Photography & video · Detailed description | Share your brief, locations, intended use and preferred timing. The creative plan, flight profile, crew and any permissions are agreed in advance. Camera installations and specialist aerial work require separate operational review. | journey.ts |
| `servicesServiceLink` | Services · Link | Explore the service | i18n.ts |
| `transfersKicker` | Ground transfers · Eyebrow | The journey on the ground | journey.ts |
| `transfersTitle` | Ground transfers · Heading | A smoother arrival. A considered departure. | journey.ts |
| `transfersStatus` | Ground transfers · Status label | Ground transfers · on request | journey.ts |
| `transfersBody` | Ground transfers · Text | Ask A-JET to coordinate the ground legs of your itinerary, including airport arrivals and onward transfers. A dedicated service with two A-JET branded vehicles is being developed; availability is confirmed with your request. | journey.ts |
| `transfersAction` | Ground transfers · Link 1 | Discuss ground arrangements | journey.ts |
| `servicesTransfersLink` | Ground transfers · Link 2 | Explore ground transfer arrangements | i18n.ts |
| `missionsTitle` | Purposes · Heading | For a visit, an occasion or an important mission. | journey.ts |
| `mission1Title` | Purpose 1 · Heading | Discover Mongolia | journey.ts |
| `mission1Body` | Purpose 1 · Text | Private travel for international visitors, with the flight and supporting services coordinated around the itinerary. | journey.ts |
| `mission2Title` | Purpose 2 · Heading | Business & private travel | journey.ts |
| `mission2Body` | Purpose 2 · Text | A schedule built around meetings, remote destinations and time with the people who matter. | journey.ts |
| `mission3Title` | Purpose 3 · Heading | Search & rescue support | journey.ts |
| `mission3Body` | Purpose 3 · Text | A-JET participates in search and rescue work. Specialist requests are reviewed with the appropriate operational teams; this website is not an emergency dispatch service. | journey.ts |
| `requestsTitle` | Requests & quotation · Eyebrow | Tell us when you would like to travel. | journey.ts |
| `pricingTitle` | Requests & quotation · Heading | A personal plan. A written quote. | journey.ts |
| `pricingBody` | Requests & quotation · Text | Share your route, dates and service preferences. Our team will confirm availability, the charging basis and a written quotation for your journey. | journey.ts |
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

### Fleet (31)

Shown on: `/fleet` — `fleet/page.tsx`, `CabinExperience`, `AircraftGallery`, `PassengerGuide`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `fleetKicker` | Page introduction · Eyebrow | The fleet | i18n.ts |
| `fleetTitle` | Page introduction · Heading | Your journey. The right aircraft. | i18n.ts |
| `fleetIntro` | Page introduction · Introduction | Explore the aircraft, then tell us about your route, passengers and luggage. Our team will confirm the right aircraft and availability for your journey. | i18n.ts |
| `fleetBookButton` | Aircraft · Button | Fly this aircraft | i18n.ts |
| `fleetNoPhoto` | Aircraft · Caption | Photography to be supplied | i18n.ts |
| `fleetEmpty` | Aircraft · Note | Fleet details are coming soon. | i18n.ts |
| `cabinKicker` | Cabin · Eyebrow | Inside the EC145 | journey.ts |
| `cabinTitle` | Cabin · Heading | Space for your people. Care in every detail. | journey.ts |
| `cabinIntro` | Cabin · Introduction | An Airbus EC145 cabin for up to eight passengers. Room to share the journey, with arrangements shaped around your group. | journey.ts |
| `cabinNote` | Cabin · Note | Passenger capacity and baggage allowance are confirmed for the aircraft configuration, route and conditions of your flight. | journey.ts |
| `cabinViewButton` | Cabin · Button 1 | Cabin | journey.ts |
| `cabinExteriorButton` | Cabin · Button 2 | Exterior | journey.ts |
| `cabinStudioLink` | Cabin · Link | Explore in 3D | journey.ts |
| `cabinCare1Title` | Care point 1 · Heading | A considered welcome | journey.ts |
| `cabinCare1Body` | Care point 1 · Text | A clear meeting plan and a personal briefing before you board. | journey.ts |
| `cabinCare2Title` | Care point 2 · Heading | Comfort, considered | journey.ts |
| `cabinCare2Body` | Care point 2 · Text | Share your seating, headset, luggage and accessibility needs before the journey. | journey.ts |
| `cabinCare3Title` | Care point 3 · Heading | Privacy, respected | journey.ts |
| `cabinCare3Body` | Care point 3 · Text | Your itinerary and any photography arrangements are agreed around your preferences. | journey.ts |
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
| `aboutKicker` | Eyebrow | About Ajet | i18n.ts |
| `aboutTitle` | Heading | The world outside. Peace inside. | i18n.ts |
| `aboutIntro` | Introduction | For 25 years, A-JET has brought experience and care to helicopter travel in Mongolia. We value your time, your privacy and the peace of mind you bring on board. | i18n.ts |
| `aboutBody` | Text | Beyond the window: open steppe, mountain ridges and a new perspective. Inside: time to pause and enjoy the view. The preparation behind each flight is our responsibility; the journey is yours. | i18n.ts |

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
| `padsIntro` | Introduction | Landing sites across the city and its approaches. Tell us which is closest to where you need to be and we will build the flight around it. | i18n.ts |
| `padsNote` | Note | This is not the whole map. Outside the city we can land almost anywhere with a safe approach — if a site does not exist yet, we will survey one. | i18n.ts |

### Tour itineraries (17)

Shown on: `/estimate` (planner, tours and destinations; `/destinations` redirects there), `/helipads` — `LakeTour`, `ExperienceCollection`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `destKicker` | Page introduction · Eyebrow | Destinations | i18n.ts |
| `toursTitle` | Page introduction · Heading | Tour itineraries | i18n.ts |
| `destIntro` | Page introduction · Introduction | We are not limited to a route map. If it has a safe landing site, we can reach it — and if it doesn't, we will survey one. | i18n.ts |
| `destTitle` | Page introduction · Subheading | Everywhere in Mongolia. | i18n.ts |
| `lakeTitle` | Khagiin Khar Lake tour · Heading | Khagiin Khar Lake helicopter tour | lake-tour.ts |
| `lakeLegend` | Khagiin Khar Lake tour · Subheading | Choose your route | i18n.ts |
| `lakeNotice` | Khagiin Khar Lake tour · Note | Please confirm your booking 2–3 days before the tour begins. | lake-tour.ts |
| `lakeCta` | Khagiin Khar Lake tour · Button | Enquire about this route | i18n.ts |
| `experiencesKicker` | Experiences · Eyebrow | MONGOLIA, FROM ANOTHER PERSPECTIVE | i18n.ts |
| `experiencesTitle` | Experiences · Heading | More than a destination. | i18n.ts |
| `experiencesIntro` | Experiences · Introduction | What brings you here? Start with an idea. We will explore what is possible together. | i18n.ts |
| `experience1Title` | Experience 1 · Heading | A different pace | i18n.ts |
| `experience1Body` | Experience 1 · Text | Time in nature, meaningful stops and an itinerary shaped around you. | i18n.ts |
| `experience2Title` | Experience 2 · Heading | Time, well spent | i18n.ts |
| `experience2Body` | Experience 2 · Text | Connect meetings, remote locations and onward travel in one considered plan. | i18n.ts |
| `experience3Title` | Experience 3 · Heading | Moments to keep | i18n.ts |
| `experience3Body` | Experience 3 · Text | Plan an occasion with photography, catering and thoughtful details. | i18n.ts |

### Airport Express (7)

Shown on: `/airport-express` — `AirportExpress`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `expressName` | Eyebrow | Airport Helicopter Express Service | experiences.ts |
| `expressTitle` | Heading | From arrival to your next chapter. | experiences.ts |
| `expressIntro` | Introduction | A direct helicopter connection between Chinggis Khaan International Airport and Ulaanbaatar. Choose your city landing site; our team will coordinate your transfer. | experiences.ts |
| `expressDirections` | Caption | Airport to city · City to airport | experiences.ts |
| `expressRequest` | Button | Plan this transfer | experiences.ts |
| `expressPickup` | Note 1 | The exact airport meeting point will be confirmed by our team. | experiences.ts |
| `expressFlightNote` | Note 2 | Flight time excludes ground transfers. Weather, landing permissions and aircraft availability are confirmed for each request. Pricing will be provided in your written quote. | experiences.ts |

### Lounges (9)

Shown on: `/lounges`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `loungeKicker` | Eyebrow | A quieter beginning | experiences.ts |
| `loungeTitle` | Heading | Your journey starts before take-off. | experiences.ts |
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
| `careerKicker` | Eyebrow | Build the next chapter | experiences.ts |
| `careerTitle` | Heading | Good journeys begin with good people. | experiences.ts |
| `careerIntro` | Introduction | As A-JET prepares for its next stage, including a new hangar, we would like to hear from people who bring care, skill and responsibility to aviation. | experiences.ts |
| `careerOpenPositions` | Subheading | Open positions | experiences.ts |
| `careerNoPositions` | Text | New roles will be published here as recruitment opens. In the meantime, you can register your interest for future opportunities. | experiences.ts |

### Journey planner (2)

Shown on: `/estimate` — `FlightPlanner`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `plannerTitle` | Heading | Where will we ⏎ take you? | i18n.ts |
| `plannerTourLink` | Link | Explore the Khagiin Khar Lake tour | i18n.ts |

### Request page (2)

Shown on: `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `quoteTitle` | Heading | Service request | i18n.ts |
| `heroPhone` | Phone number label | Speak to us | i18n.ts |

### Call to action (5)

Shown on: `/fleet`, `/about`, `/safety`, `/helipads`, `/estimate`, `/quote`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `ctaKicker` | Eyebrow | Ready when you are | i18n.ts |
| `ctaTitle` | Heading | Where would you like to go? | i18n.ts |
| `ctaSub` | Text | Share your route, dates and service preferences. Our team will review availability and return a written quotation, including any catering, photography and ground arrangements. | i18n.ts |
| `ctaButton` | Button | Request a quote | i18n.ts |
| `moreLink` | Shared · Link | View all | i18n.ts |

### Menu (12)

Shown on: every page — `SiteHeader`, `SiteFooter`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `navEstimate` | Link 1 | Plan your journey | i18n.ts |
| `navFleet` | Link 2 | Fleet | i18n.ts |
| `navServices` | Link 3 | Services | i18n.ts |
| `navTours` | Link 4 | Tour itineraries | i18n.ts |
| `navAirportExpress` | Link 5 | Airport Express | experiences.ts |
| `navLounges` | Link 6 | Lounges | experiences.ts |
| `navCareers` | Link 7 | Careers | experiences.ts |
| `navSafety` | Link 8 | Safety | i18n.ts |
| `navAbout` | Link 9 | About | i18n.ts |
| `navHelipads` | Link 10 | Helipads | i18n.ts |
| `navExplore` | Subheading | Explore A-JET | experiences.ts |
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
| `contactPhone` | Contact · Phone | *(empty — hidden until set)* | — |
| `contactEmail` | Contact · Email | *(empty — hidden until set)* | — |

### Search engines (1)

Shown on: `<meta name="description">`, Open Graph fallback — `layout.tsx`, `lib/seo.ts`

| Key | Admin label | Default (English) | Default lives in |
| --- | --- | --- | --- |
| `siteDescription` | Description | Private helicopter charter in Mongolia, VIP catering with Sparrow, photography and video. Personal travel arrangements, confirmed by the A-JET team. | i18n.ts |
