import Link from "next/link";
import type { ReactNode } from "react";
import { companyVoice } from "@/lib/company-voice";
import { servicePath, type CharterService, type CharterServiceId } from "@/lib/charter-services";
import type { SiteText } from "@/lib/cms-fields";
import { isPartnerPost, partners } from "@/lib/partners";
import { blogPageCopy, homeCopy } from "@/lib/home-copy";
import { textLocale, type Locale } from "@/lib/i18n";
import { mediaUrl, photoSrcSet, type MediaSlot } from "@/lib/media";
import { slotPhoto } from "@/lib/photos";
import ServicePeek, { type PeekService } from "@/components/home/ServicePeek";
import MerchPeek from "@/components/home/MerchPeek";
import BlogPeek from "@/components/home/BlogPeek";
import HelipadCards from "@/components/home/HelipadCards";
import LoungePeek from "@/components/home/LoungePeek";
import { paragraphs, type PublicBlogPost } from "@/lib/blog-types";
import { pageText } from "@/lib/text/page-text";
import { serviceRequestText } from "@/lib/text/service-request";
import { experienceCopy, landingAreas, type LandingSite } from "@/lib/experiences";
import { getMediaSlots } from "@/lib/content";
import { inStock, priceLabel, shopText, type ShopProduct } from "@/lib/shop-types";
import SlotImage from "@/components/SlotImage";
import type { HomeCard } from "@/lib/home-cards";
import { applyOrder } from "@/lib/layout-order";
import styles from "./HomeEditorial.module.css";
import { loc } from "@/lib/zh";

// The home page sections of the December 2026 design ("Home - Section 02"), below the aircraft band and the figures:
// Popular Flight Destinations (a row of photo cards that scrolls sideways), the six service cards (full photo cards that grow into a
// window with the details and more photos, ServicePeek), the Ulaanbaatar landing sites and the latest blog posts (BlogPeek). Photographs are the A-JET livery edits.

const arrow = <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** A section heading with the thin gold bar on its left ("Popular Flight Destinations", "Medical & Urgent Transport"). */
export function BarHeading({ id, children, gold = false }: { id: string; children: ReactNode; gold?: boolean }) {
  return <h2 id={id} className={`nd-bar-title${gold ? " nd-bar-title--gold" : ""}`}>{children}</h2>;
}

/** Popular destinations as panels in the Lounge feature's style, the photo side alternating. Each image remains editable in the site photo editor. */
/** Popular Destinations: the four built-in panels and the ones staff added (website editor), in the editor's order without the ones
 *  it hid (`order`, `hidden`: layout scope home.destinations). */
export function Destinations({ locale, cms, services, slots, posts, added = [], order, hidden }: {
  locale: Locale; cms: SiteText; services: CharterService[]; slots: readonly MediaSlot[]; posts?: PublicBlogPost[];
  added?: HomeCard<"destinations">[]; order?: readonly string[]; hidden?: readonly string[];
}) {
  const t = homeCopy[locale];
  const about = partnerDescriptions(posts ?? [], locale);
  const trip = (id: CharterServiceId, slot: string, image?: string): PeekService[] => {
    const service = services.find((item) => item.id === id);
    return service ? [peekService(service, locale, slots, { key: slot, image }, about)] : [];
  };
  const lake = slotPhoto(slots, "home-dest-lake");
  const cards: PeekService[] = [
    {
      id: "khagiin-khar", title: cms.homeLakeTitle, href: `/${locale}/estimate#tours`,
      photo: { src: lake.src, srcSet: photoSrcSet(lake.image), alt: pageText[locale].homeSections.theAJetEc145, style: lake.style, slot: lake["data-slot"] },
      paragraphs: [cms.homeLakeBody], lists: [], facts: [],
      gallery: ["/img/ajet/ec145-lake-allterrain.webp"].map((src) => ({ src: mediaUrl(src), srcSet: photoSrcSet(src), alt: "" })),
    },
    ...trip("scenic-tour", "home-dest-scenic", "/img/ajet/ec145-rooftop-clouds.webp"),
    ...trip("resort-transfers", "home-dest-resort", "/img/ajet/butele-winter-ec145.webp"),
    ...trip("hunting", "home-dest-hunting", "/img/ajet/ec145-river-valley.webp"),
    ...added.map(({ id, content }): PeekService => ({
      id, title: loc(content.title, locale), href: content.href || `/${locale}`, noButton: !content.href,
      photo: { src: mediaUrl(content.imageKey), srcSet: photoSrcSet(content.imageKey), alt: loc(content.alt, locale) || loc(content.title, locale), style: { objectPosition: `${content.focalX}% ${content.focalY}%` } },
      paragraphs: paragraphs(loc(content.body, locale)), lists: [], facts: [], gallery: [],
    })),
  ];
  const shown = applyOrder(cards, order, (card) => card.id, hidden);
  if (shown.length === 0) return null;
  // Some older CMS entries lead with the company name. Keep this editorial feature focused on the experience.
  const editorialCards = shown.map((card) => ({
    ...card,
    paragraphs: card.paragraphs.map((text) => companyVoice(text, textLocale(locale))),
  }));
  return (
    <section className={`nd-section nd-destinations ${styles.destinations}`} aria-labelledby="destinations-title">
      <div className="fig-wrap">
        <header className={styles.destinationHeader}>
          <BarHeading id="destinations-title" gold>{t.destinationsTitle}</BarHeading>
        </header>
        <ServicePeek services={editorialCards} editorial editorialLabel={t.destinationLabel} list="home.destinations"
          labels={{ close: blogPageCopy[locale].close, book: cms.servicePageBook, more: t.discover, previous: t.prev, next: t.next }} />
      </div>
    </section>
  );
}

/** Merch: every product of the admin Shop screen on the service cards' look, three to a row. Each opens in a window (MerchPeek)
 *  with its price, description and the way to order, so the home page needs no shop page. */
export function MerchSection({ locale, cms, products }: { locale: Locale; cms: SiteText; products: ShopProduct[] }) {
  if (products.length === 0) return null;
  return (
    <section id="merch" className="nd-section" aria-labelledby="merch-title">
      <div className="fig-wrap nd-service-peek">
        <div className="nd-head"><h2 id="merch-title" className="nd-title">{cms.shopTitle}</h2></div>
        <MerchPeek products={products.map((product) => ({
          id: product.id, href: `/${locale}/shop/${product.slug}`, name: loc(product.name, locale),
          image: product.imageKey ? mediaUrl(product.imageKey) : null,
          price: product.priceMinor === null ? null : inStock(product) ? priceLabel(product, locale) : shopText[locale].outOfStock,
          description: loc(product.description, locale), variants: product.variants.map((variant) => loc(variant.label, locale)).join(" · "),
        }))} labels={{ close: blogPageCopy[locale].close, order: shopText[locale].order, orderHref: "#contact" }} />
      </div>
    </section>
  );
}

/** The Lounge panel, above the merch and the weather: one photo with the words on its blurred side. Pressing it opens a window (LoungePeek). */
export function LoungeWeatherFeature({ locale, cms, slots }: { locale: Locale; cms: SiteText; slots: readonly MediaSlot[] }) {
  const copy = experienceCopy[locale];
  const t = homeCopy[locale];
  const photo = slotPhoto(slots, "lounge-1");
  // The pop-up's slideshow: the Lounge photo, then the A-JET items (slots lounge-2 to lounge-7; the pilot suit was kept back for the About page and the tote bag is in the merch), shown whole on white since most
  // are product shots on a white ground. The food photographs (the juice, then The Apollo's meal box; 25 December 2026) fill the frame instead.
  const photographs = ["lounge-2", "lounge-8"];
  const gallery = [...photographs, "lounge-3", "lounge-4", "lounge-6", "lounge-7"].map((key) => {
    const item = slotPhoto(slots, key);
    const fit = photographs.includes(key) ? { objectFit: "cover" as const } : { objectFit: "contain" as const, backgroundColor: "var(--ajet-white)" };
    return { src: item.src, srcSet: photoSrcSet(item.image), alt: loc(item.alt, locale), style: { ...item.style, ...fit }, slot: item["data-slot"] };
  });
  return (
    <section className={`fig-section ${styles.loungeSection}`} aria-labelledby="home-lounge-title">
      <div className="fig-wrap">
        <LoungePeek href={`/${locale}/lounge`} title={cms.loungeTitle} kicker={copy.loungeKicker} intro={copy.loungeIntro} gallery={gallery}
          photo={{ src: photo.src, srcSet: photoSrcSet(photo.image), alt: loc(photo.alt, locale), style: photo.style, slot: photo["data-slot"] }}
          labels={{ open: t.loungeLink, more: t.discover, close: blogPageCopy[locale].close, previous: t.prev, next: t.next }} />
      </div>
    </section>
  );
}

/** Line icons for the service tiles, drawn in the gold accent (design: Services and Home). */
export const serviceIcons: Record<string, ReactNode> = {
  "airport-express": <path d="M3 19h18M4.5 13.5l3.2 1 6.8-2.2 4.4-1.4a1.6 1.6 0 0 0-1-3l-4.2 1.4-5-4.3-1.8.6 2.8 4.8-3.3 1.1-2-1.6-1.2.4z" />,
  "air-ambulance": <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M12 8v8M8 12h8" /></>,
  "photo-film": <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="m4 16 4.5-4.5 3.5 3.5 2.5-2.5L20 18" /><circle cx="15.5" cy="8.5" r="1.3" /></>,
  "scenic-tour": <path d="M4 20V9h5v11M9 20V4h7v16M16 20v-8h4v8M3 20h18M11.5 7.5h2M11.5 10.5h2M11.5 13.5h2M6 12h1M6 15h1M18 15h0" />,
  "special-events": <path d="m12 3 2.2 5 5.3.5-4 3.6 1.2 5.3L12 14.6 7.3 17.4l1.2-5.3-4-3.6 5.3-.5zM12 1v1M3 6l1 .6M21 6l-1 .6" />,
  "resort-transfers": <path d="M4 20v-6h6v6M4 14l3-3 3 3M13 20v-9a4 4 0 0 1 8 0M17 7V5M13 20h8M15 20v-4h4v4" />,
  hunting: <path d="M3 20 10 8l3 5 2-3 6 10zM15 6a2 2 0 1 0 0-.01" />,
  catering: <path d="M4 17h16M5 17a7 7 0 0 1 14 0M12 8V6M10 6h4M3 20h18" />,
  photography: <><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3.2" /></>,
  transfers: <path d="M3 16V9a2 2 0 0 1 2-2h9l4 4h2a1 1 0 0 1 1 1v4h-2M3 16h2m4 0h6M7 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM17 18a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM5 10h8" />,
  camper: <path d="M3 17V8h12l3 4h3v5h-2M3 17h2m4 0h6M7 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM17 19a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM6 11h5" />,
};

export function ServiceIcon({ id }: { id: string }) {
  return <svg className="nd-icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{serviceIcons[id] ?? serviceIcons["airport-express"]}</svg>;
}

/** The services on the home and Services pages. The car service is offered on the request form only. */
const SHOWN_SERVICES = new Set<CharterServiceId>(["airport-express", "air-ambulance", "photo-film", "scenic-tour", "special-events", "resort-transfers"]);

/** Their cards, in the order and with the shown/hidden choice of the admin Services screen (getCharterServices() sorts and leaves out
 *  hidden ones). `slots` (home page): each card's photo can be replaced on its own. */
export const serviceCards = (services: CharterService[], locale: Locale, slots?: readonly MediaSlot[], posts?: PublicBlogPost[]) => {
  const about = partnerDescriptions(posts ?? [], locale);
  return services.filter((service) => SHOWN_SERVICES.has(service.id)).map((service) => peekService(service, locale, slots, undefined, about));
};

/** Each partner's description for the service pop-ups: the text of its post in the Partners section (24 December 2026). */
function partnerDescriptions(posts: PublicBlogPost[], locale: Locale) {
  const about = new Map<string, string[]>();
  for (const post of posts) {
    if (post.partner && !about.has(post.partner.id)) about.set(post.partner.id, paragraphs(post.body).map((text) => companyVoice(text, textLocale(locale))));
  }
  return about;
}

/** A service as ServicePeek shows it: the card photo (with `slots`, a home photo slot: home-service-<id>, or `card` for another
 *  slot and its photo), the text, facts and the service's other photos. */
function peekService(service: CharterService, locale: Locale, slots?: readonly MediaSlot[], card?: { key: string; image?: string }, about?: Map<string, string[]>): PeekService {
  const still = card?.image ?? ((service.video && service.gallery?.[0]) || service.image);
  const slot = slots ? slotPhoto(slots, card?.key ?? `home-service-${service.id}`, still) : null;
  const image = slot?.image ?? still;
  const style = slot?.style ?? (service.imagePosition ? { objectPosition: service.imagePosition } : undefined);
  const lists = [
    ...(service.groups ?? []).map((group) => ({ title: loc(group.label, locale), items: group.items.map((item) => loc(item, locale)) })),
    ...(service.details?.list?.length ? [{ title: loc(service.details.listTitle, locale), items: service.details.list.map((item) => loc(item, locale)) }] : []),
  ];
  return {
    id: service.id, book: service.id, title: loc(service.title, locale), href: servicePath(locale, service.id),
    photo: { src: mediaUrl(image), srcSet: photoSrcSet(image), alt: loc((card && slot ? slot.alt : service.imageAlt), locale), style, slot: slot?.["data-slot"] },
    paragraphs: service.details?.paragraphs?.length ? service.details.paragraphs.map((text) => loc(text, locale)) : [loc(service.body, locale)],
    lists,
    facts: service.facts.map((fact) => loc(fact.value, locale)),
    gallery: (service.gallery ?? []).filter((src) => src !== image).map((src) => ({ src: mediaUrl(src), srcSet: photoSrcSet(src), alt: "" })),
    partners: peekPartners(service, locale, about),
  };
}

/** The service's partners for its pop-up, each with its description: the text of its post in the Partners section (`posts`), or
 *  else the medical partners' and resorts' own lines, the service's text about its partner, or what the partner does. */
function peekPartners(service: CharterService, locale: Locale, posts?: Map<string, string[]>): PeekService["partners"] {
  const ids = [...new Set([...(service.providers ?? service.logos ?? []), ...(service.partner ? [service.partner] : [])])];
  if (!ids.length) return undefined;
  const words = pageText[locale].serviceRequest;
  const info = serviceRequestText[locale].providerInfo;
  const about = loc(service.details?.partnerAbout, locale)?.trim();
  return {
    label: ids.length > 1 ? words.partners : words.partner,
    items: ids.map((id) => ({ id, about: posts?.get(id) ?? [info[id] ?? (id === service.partner && about ? about : loc(partners[id].role, locale))] })),
  };
}

export function ServiceTiles({ locale, cms, services, slots, posts }: { locale: Locale; cms: SiteText; services: CharterService[]; slots: readonly MediaSlot[]; posts?: PublicBlogPost[] }) {
  return (
    <section id="charter" className="nd-section onepage-section" aria-labelledby="charter-title">
      <div className="fig-wrap">
        <div className="nd-head">
          <h2 id="charter-title" className="nd-title">{cms.charterSectionTitle}</h2>
          <p className="nd-lede">{homeCopy[locale].servicesIntro}</p>
        </div>
      </div>
      <ServicePeek services={serviceCards(services, locale, slots, posts)}
        labels={{ close: blogPageCopy[locale].close, book: cms.servicePageBook, more: homeCopy[locale].discover,
          previous: homeCopy[locale].prev, next: homeCopy[locale].next }} />
    </section>
  );
}

const smallHospitalStill = mediaUrl("/img/ajet/emergency-intermed-poster.webp");

/** The blog posts, above the weather, without the posts about partners (those are in PartnersSection below). Pressing a card grows
 *  it into a window with the post's opening (BlogPeek). */
export function BlogSection({ locale, cms, posts }: { locale: Locale; cms: SiteText; posts: PublicBlogPost[] }) {
  const own = posts.filter((post) => !isPartnerPost(post));
  if (own.length === 0) return null;
  return (
    <section id="home-blog" className="nd-section" aria-labelledby="home-blog-title">
      <BlogPeek eyebrow={pageText[locale].homeSections.blogLabel} heading={<h2 id="home-blog-title" className="nd-title nd-rail__title">{cms.blogPageTitle}</h2>}
        label={cms.blogPageTitle} labels={peekLabels(locale)} posts={peekPosts(own, locale)} />
    </section>
  );
}

/** "Partners", under the blog (client, 22 December 2026): the posts about partners and partner resorts, in the blog's panels and
 *  window. */
export function PartnersSection({ locale, posts }: { locale: Locale; posts: PublicBlogPost[] }) {
  const about = posts.filter((post) => isPartnerPost(post));
  if (about.length === 0) return null;
  const title = pageText[locale].homeSections.partnersTitle;
  return (
    <section id="home-partners" className="nd-section" aria-labelledby="home-partners-title">
      <BlogPeek eyebrow={pageText[locale].homeSections.partnerLabel} heading={<h2 id="home-partners-title" className="nd-title nd-rail__title">{title}</h2>}
        label={title} labels={peekLabels(locale)} posts={peekPosts(about, locale)} />
    </section>
  );
}

const peekLabels = (locale: Locale) => {
  const t = blogPageCopy[locale];
  return { discover: t.discover, close: t.close, previous: homeCopy[locale].prev, next: homeCopy[locale].next };
};

function peekPosts(posts: PublicBlogPost[], locale: Locale) {
  return posts.map((post) => {
    const title = post.id === "ec145-helicopter" ? homeCopy[locale].aircraftPostTitle : post.title;
    const opening = paragraphs(post.body).map((text) => companyVoice(text, textLocale(locale)));
    const related = post.id === "ec145-helicopter"
      ? ["/img/ajet/ec145-hangar.webp", "/img/ajet/ec145-lake-allterrain.webp"]
      : post.id === "ec145-medical-flights"
        ? ["/img/ajet/ec145-rooftop-snow.webp"]
        // MIAT's own photo of its 787 (miat.com, used with MIAT's permission).
        : post.id === "partner-miat"
          ? ["/img/ajet/miat-787-sea.webp"]
          // The SUV leads the panel; the window adds the van (client's photos, 23 December 2026).
          : post.id === "guest-transfers"
            ? ["/img/ajet/sprinter-helipad.webp"]
            : [];
    const own = post.image ? [{ src: post.image.src, alt: post.image.alt, style: { objectPosition: post.image.objectPosition } }] : [];
    const relatedAlt = post.id === "guest-transfers" ? homeCopy[locale].transferVanAlt : homeCopy[locale].aircraftPhotoAlt;
    const more = related.map((src) => ({ src: mediaUrl(src), srcSet: photoSrcSet(src), alt: relatedAlt }));
    // The hospital still is a 576px video frame, too small for a panel: the window keeps it, the panel leads with a rooftop landing.
    const images = (post.image?.src === smallHospitalStill ? [...more, ...own] : [...own, ...more])
      .filter((image, index, all) => all.findIndex((candidate) => candidate.src === image.src) === index);
    return { id: post.id, title, href: `#${post.id}`, images, opening, partner: post.partner };
  });
}

/** The four helipad photo slots (lib/photo-slots.ts), repeated when there are more sites, for sites without a photo of their own. */
const padSlots = ["home-pad-1", "home-pad-2", "home-pad-3", "home-pad-4"];

/** "Where we can set you down in Ulaanbaatar": the landing sites from the admin Routes screen. A card opens a map
 *  with a pin once a site's coordinates are entered there; until then, one of its area if that is known (landingAreas). */
export function Helipads({ locale, cms, sites, slots }: { locale: Locale; cms: SiteText; sites: LandingSite[]; slots: readonly MediaSlot[] }) {
  if (sites.length === 0) return null;
  return (
    <section id="helipads" className="nd-section" aria-labelledby="helipads-title">
      <div className="fig-wrap">
        <div className="nd-head">
          <h2 id="helipads-title" className="nd-title">{cms.padsTitle}</h2>
          <p className="nd-lede">{cms.padsIntro}</p>
        </div>
        <HelipadCards labels={{ close: blogPageCopy[locale].close, directions: homeCopy[locale].directions }}
          pads={sites.map((site, index) => {
            const photo = slotPhoto(slots, padSlots[index % padSlots.length]);
            return {
              id: site.id, name: loc(site, locale),
              point: site.latitude != null && site.longitude != null ? { lat: site.latitude, lng: site.longitude } : landingAreas[site.id] ?? null,
              // A site's own photo (Routes screen) is not a shared slot, so the on-site editor leaves it alone.
              photo: site.photo
                ? { src: mediaUrl(site.photo.key), srcSet: photoSrcSet(site.photo.key), style: { objectPosition: `${site.photo.focalX}% ${site.photo.focalY}%` } }
                : { src: photo.src, srcSet: photoSrcSet(photo.image), style: photo.style, slot: photo["data-slot"] },
            };
          })} />
      </div>
    </section>
  );
}

/** The closing band of the inner pages: "Tell us where you'd like to go." and one outlined button to the request form (/quote), on a
 *  photo that runs edge to edge and fades into the page above and below (December 2026). The photo is "cta-band" on the Photos screen. */
export async function CtaBand({ locale, cms }: { locale: Locale; cms: SiteText }) {
  const slots = await getMediaSlots();
  return (
    <section className="nd-cta nd-cta--photo" aria-labelledby="cta-title">
      <SlotImage className="nd-cta__photo" slots={slots} slot="cta-band" locale={locale} alt="" width="2400" height="1350" loading="lazy" />
      <div className="fig-wrap">
        <h2 id="cta-title" className="nd-title">{cms.ctaTitle}</h2>
        <Link className="nd-button" href={`/${locale}/quote`}>{cms.navQuote}</Link>
      </div>
    </section>
  );
}
