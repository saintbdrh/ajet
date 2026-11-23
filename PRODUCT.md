# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Clients who book helicopter flights in Mongolia, with no single group taking priority:

- foreign tourists (scenic trips, the lake tour, airport transfers; mostly in English);
- Mongolian private clients and families (trips and celebrations; mostly in Mongolian);
- companies and government (charters for sites, officials and crews, often booked by an assistant);
- travel agencies booking for their own clients.

Staff use the admin: a small team (owner, dispatcher, content editor, HR, sometimes one person holding several roles). They work from office computers and from phones: content and HR mostly at a desk, dispatch and quick replies often on a phone.

## Product Purpose

Ajet (A-JET Aviation) is a helicopter charter site with a staff admin. Visitors plan a journey, read about the fleet, services, helipads and safety, and send a flight request; the team reviews it, sends a priced offer by email, and the client approves or declines through a private link. Success is a request that turns into a confirmed, completed flight, handled quickly and without mistakes.

## Positioning

Private helicopter charter in Mongolia, arranged by a team that confirms every flight (route, aircraft, seats and availability) by hand instead of instant online booking. Services offered alongside the flight: catering (with Sparrow), aerial photography and video, transfers, airport express, and the Khagiin Khar lake tour.

## Operating Context

- Public site in Mongolian (default) and English, routes `/mn/...` and `/en/...`.
- Request workflow: requested → in review → quoted → approved/declined/expired → confirmed → completed, with closed; enforced in the database.
- Admin: Today page, requests with detail pages, calendar, customers and companies, reports, flights, website editor (live page with on-site editing and hide/show of sections), text, photos, media library, aircraft, destinations, routes, prices, SEO per page, announcement banner, HR, users with combined roles, notifications, email templates, settings with audit log.
- Staff notifications by email, SMS (operator adapter still a stub) and Telegram.
- Staff sign in through Cloudflare Access; an in-app login exists on another branch and was deliberately not brought in.

## Capabilities and Constraints

- Next.js 16 App Router on Cloudflare Workers (OpenNext), Postgres, S3-compatible storage (R2); kept portable for a future VPS.
- The public look is locked to the designer's Figma file: no changes to fonts, colours or visual design. Work on the public site covers functions, features, content structure, accessibility, performance and layout fixes that keep the Figma design intact.
- Mongolian first: Mongolian is the default language and must read naturally; English is second. Every visible string exists in both.
- Money is stored in minor units with a currency; aircraft specs and destination coordinates stay hidden until verified from a source.

## Brand Commitments

- Name: A-JET Aviation / Ajet, with the existing logo in `public/img/brand/`.
- Visual identity: the designer's Figma file ("Desktop - 10", November 2026), implemented in `app/identity.css` with tokens in `app/tokens.css`. Binding; not to be restyled.

## Evidence on Hand

- Real photography and video in `public/img/` and media slots; flight statistics appear only when real flights exist.
- Not yet provided and never to be invented: certificate details (AOC, AMO), crew, insurance, prices and safety claims. They stay placeholders until the owner supplies real data. No invented testimonials, clients or figures.

## Product Principles

1. Truth before polish: show only verified facts; placeholders stay visibly placeholders.
2. Mongolian first, English always: both languages are complete and natural.
3. A request is never lost: every step is recorded, recoverable and visible to staff.
4. Staff work fast on any screen: the admin is scannable on a desk and usable on a phone.
5. The Figma look is fixed; improvements come through function, clarity, access and speed.

## Accessibility & Inclusion

Works with a keyboard and screen readers, keeps readable contrast within the locked palette, and stays light and fast on older phones and slow mobile data in the countryside.
