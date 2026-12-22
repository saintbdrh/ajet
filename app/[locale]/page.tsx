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

// Home page, built from the December 2026 design ("Home - Domestic Flights", "Home - International Flights", "Home - Section 02"):
// the hero with the booking bar, the aircraft band, the figures, Popular Flight Destinations, the six services in an expandable photo
// grid, and the Ulaanbaatar landing sites; then the latest three blog posts and the weather map (client requests, December 2026).

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [cms, slots, services, sites, posts, fleet, products] = await Promise.all([getSiteText(locale), getMediaSlots(), getCharterServices(), getLandingSites(), getPublicBlogPosts(locale), getFleet(), getShopProducts()]);
  const mn = locale === "mn";
  const hero = photoOf(slots, "home-hero");
  const heroPhoto = photoProps(slots, "home-hero", locale);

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

      <AnimatedStats id="stats" className="nd-stats" label={pageText[mn ? "mn" : "en"].home.aJetInNumbers} stats={companyStats(cms, locale, fleet.find((aircraft) => !aircraft.placeholder))} />
      <FleetShowcase locale={locale} />
      <Destinations locale={locale} cms={cms} services={services} slots={slots} />
      <ServiceTiles locale={locale} cms={cms} services={services} slots={slots} />
      <Helipads locale={locale} cms={cms} sites={sites} slots={slots} />
      <BlogSection locale={locale} cms={cms} posts={posts} />
      <PartnersSection locale={locale} posts={posts} />
      <LoungeWeatherFeature locale={locale} cms={cms} slots={slots} />
      <MerchSection locale={locale} cms={cms} products={products} />
      <WeatherBand locale={locale} />
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
