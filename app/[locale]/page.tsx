import SlotImage from "@/components/SlotImage";
import { withSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import HeroClouds from "@/components/home/HeroClouds";
import { getCharterServices } from "@/lib/charter-services-store";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import HashScroll from "@/components/home/HashScroll";
import AnimatedStats from "@/components/home/AnimatedStats";
import { BookingSection } from "@/components/home/HomeFeatures";
import { Destinations, Helipads, ServiceTiles } from "@/components/home/HomeSections";
import { companyStats } from "@/lib/company-stats";
import HeroQuickBook from "@/components/booking/HeroQuickBook";
import FleetShowcase from "@/components/sections/FleetShowcase";
import { getLandingSites } from "@/lib/routes";
import { pageText } from "@/lib/text/page-text";
import WeatherBand from "@/components/home/WeatherBand";

// Home page, built from the December 2026 design ("Home - Domestic Flights", "Home - International Flights", "Home - Section 02"):
// the hero with the booking bar, the aircraft band, the figures, Popular Flight Destinations, the six services and the Ulaanbaatar
// landing sites. The featured lake band, the blog teaser and the weather map of the November design were removed with it; the lake
// is the first destination card and the blog has its own page (/blog).

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [cms, slots, services, sites] = await Promise.all([getSiteText(locale), getMediaSlots(), getCharterServices(), getLandingSites()]);
  const mn = locale === "mn";

  return (
    <div className="fig-home nd-home">
      <HashScroll />
      <div id="home" className="onepage-section">
      <section className="fig-hero nd-hero" aria-labelledby="hero-title">
        <SlotImage className="fig-hero__photo" slots={slots} slot="home-hero" locale={locale} width="1168" height="880" fetchPriority="high" />
        <HeroClouds />
        <div className="fig-wrap fig-hero__copy">
          <h1 id="hero-title">{cms.homeTitle}</h1>
          {/* The booking bar (its button's wording is heroCta). It fills in the full flight request and opens it as a pop-up. */}
          <HeroQuickBook locale={locale} submitLabel={cms.heroCta} phone={cms.contactPhone} />
        </div>
      </section>
      <BookingSection locale={locale} cms={cms} slots={slots} services={services} />
      </div>

      <FleetShowcase locale={locale} />
      <AnimatedStats id="stats" className="nd-stats" label={pageText[mn ? "mn" : "en"].home.aJetInNumbers} stats={companyStats(cms, locale)} />
      <Destinations locale={locale} cms={cms} services={services} slots={slots} />
      <ServiceTiles locale={locale} cms={cms} services={services} slots={slots} />
      <Helipads locale={locale} cms={cms} sites={sites} slots={slots} />
      <WeatherBand locale={locale} />
    </div>
  );
}

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return withSeo(locale, "");
}
