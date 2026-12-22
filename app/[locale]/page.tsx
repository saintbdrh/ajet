import SlotImage from "@/components/SlotImage";
import { withSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import HeroClouds from "@/components/home/HeroClouds";
import { getCharterServices } from "@/lib/charter-services-store";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import HashScroll from "@/components/home/HashScroll";
import AnimatedStats from "@/components/home/AnimatedStats";
import { BookingSection } from "@/components/home/HomeFeatures";
import { BlogSection, Destinations, Helipads, LoungeWeatherFeature, MerchSection, PartnersSection, ServiceTiles } from "@/components/home/HomeSections";
import { getPublicBlogPosts } from "@/lib/blog";
import { companyStats } from "@/lib/company-stats";
import HeroQuickBook from "@/components/booking/HeroQuickBook";
import FleetShowcase from "@/components/sections/FleetShowcase";
import { getLandingSites } from "@/lib/routes";
import { getShopProducts } from "@/lib/shop";
import { pageText } from "@/lib/text/page-text";
import WeatherBand from "@/components/home/WeatherBand";
import MediaView from "@/components/MediaView";
import { isVideoKey, mediaUrl, slotStill, videoSources } from "@/lib/media";
import { photoOf, photoProps } from "@/lib/photos";
import { getLayout } from "@/lib/layout";
import { getHomeCards } from "@/lib/home-cards-store";
import { applyOrder, type HomeSectionId } from "@/lib/layout-order";
import type { ReactNode } from "react";

// Home page, built from the December 2026 design ("Home - Domestic Flights", "Home - International Flights", "Home - Section 02"):
// the hero with the booking bar, the aircraft band, the figures, Popular Flight Destinations, the six services in an expandable photo
// grid, and the Ulaanbaatar landing sites; then the latest three blog posts and the weather map (client requests, December 2026).

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [cms, slots, services, sites, posts, fleet, products, layout, cards] = await Promise.all([getSiteText(locale), getMediaSlots(), getCharterServices(), getLandingSites(), getPublicBlogPosts(locale), getFleet(), getShopProducts(), getLayout(), getHomeCards()]);
  const mn = locale === "mn";
  const hero = photoOf(slots, "home-hero");
  const heroPhoto = photoProps(slots, "home-hero", locale);

  // The figures: the built-in ones (the aircraft and its seats last, on their own row), with the ones staff added before that row.
  const builtInStats = companyStats(cms, locale, fleet.find((aircraft) => !aircraft.placeholder));
  const stats = applyOrder([
    ...builtInStats.filter((stat) => !stat.wide),
    ...cards.stats.map(({ id, content }) => ({ id, value: content.value, label: content.label[locale] })),
    ...builtInStats.filter((stat) => stat.wide),
  ], layout.orders["home.stats"], (stat) => stat.id, layout.hidden["home.stats"]);

  const sections: { id: HomeSectionId; node: ReactNode }[] = [
    { id: "stats", node: <AnimatedStats id="stats" className="nd-stats" label={pageText[mn ? "mn" : "en"].home.aJetInNumbers} stats={stats} list="home.stats" /> },
    { id: "fleet", node: <FleetShowcase locale={locale} /> },
    { id: "destinations", node: <Destinations locale={locale} cms={cms} services={services} slots={slots} added={cards.destinations}
      order={layout.orders["home.destinations"]} hidden={layout.hidden["home.destinations"]} /> },
    { id: "services", node: <ServiceTiles locale={locale} cms={cms} services={services} slots={slots} /> },
    { id: "helipads", node: <Helipads locale={locale} cms={cms} sites={sites} slots={slots} /> },
    { id: "blog", node: <BlogSection locale={locale} cms={cms} posts={posts} /> },
    { id: "partners", node: <PartnersSection locale={locale} posts={posts} /> },
    { id: "lounge", node: <LoungeWeatherFeature locale={locale} cms={cms} slots={slots} /> },
    { id: "merch", node: <MerchSection locale={locale} cms={cms} products={products} /> },
    { id: "weather", node: <WeatherBand locale={locale} /> },
  ];

  return (
    <div className="fig-home nd-home">
      <HashScroll />
      <div id="home" className="onepage-section">
      <section className="fig-hero nd-hero" aria-labelledby="hero-title">
        {/* The client's film (December 2026), or a photo if staff put one in the slot. The drawn clouds belong to a photo only. */}
        {isVideoKey(hero.imageKey) ? (
          <MediaView className="fig-hero__photo" video src={mediaUrl(hero.imageKey)} sources={videoSources(hero.imageKey)} poster={mediaUrl(slotStill(hero))}
            alt={hero.alt[locale]} loading="eager" style={heroPhoto.style}
            slotAttrs={{ "data-slot": heroPhoto["data-slot"], "data-image-key": heroPhoto["data-image-key"], "data-alt-mn": heroPhoto["data-alt-mn"], "data-alt-en": heroPhoto["data-alt-en"], "data-focal-x": heroPhoto["data-focal-x"], "data-focal-y": heroPhoto["data-focal-y"] }} />
        ) : (
          <>
            <SlotImage className="fig-hero__photo" slots={slots} slot="home-hero" locale={locale} width="1168" height="880" fetchPriority="high" />
            <HeroClouds />
          </>
        )}
        <div className="fig-wrap fig-hero__copy">
          <h1 id="hero-title">{cms.homeTitle}</h1>
          {/* The booking bar (its button's wording is heroCta). It fills in the full flight request and opens it as a pop-up. */}
          <HeroQuickBook locale={locale} submitLabel={cms.heroCta} phone={cms.contactPhone} />
        </div>
      </section>
      <BookingSection locale={locale} cms={cms} slots={slots} services={services} />
      </div>

      {/* The sections below the hero, in the design's order unless an editor arranged or hid them (admin: Website editor ->
          Sections, lib/layout-order.ts homeSectionIds). The markers let the website editor and the on-site editor find them. */}
      <div className="fig-home__parts" data-ajet-list="home.sections">
        {applyOrder(sections, layout.orders["home.sections"], (section) => section.id, layout.hidden["home.sections"])
          .map((section) => <div key={section.id} className="fig-home__part" data-ajet-item={section.id}>{section.node}</div>)}
      </div>
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
