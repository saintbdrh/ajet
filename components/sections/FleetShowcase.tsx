import FleetSlideshow, { type FleetFact } from "@/components/home/FleetSlideshow";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { fleetGallerySlots, photoProps } from "@/lib/photos";

const text = {
  mn: {
    kicker: "Манай нисэх парк",
    body: "Монголын цаг агаар, газар нутгийг андахгүй нисгэгчид жолоодно. Хотын дээврийн буух талбайгаас зам хүрдэггүй нуурын эрэг хүртэл та нам гүм, тайван бүхээгт аялна.",
    passengers: "зорчигчийн суудал",
    note: "Бүхээгийн тохиргоо, нислэгийн боломжийг хүсэлт бүрээр баталгаажуулна.",
    label: "EC145 нисдэг тэрэгний зургууд", prev: "Өмнөх зураг", next: "Дараах зураг",
  },
  en: {
    kicker: "Our fleet",
    body: "Flown by pilots who know Mongolia's weather and terrain. From a city rooftop to a lakeshore no road reaches, you travel in a quiet, unhurried cabin.",
    passengers: "passenger seats",
    note: "Cabin layout and availability are confirmed with every request.",
    label: "Photographs of the EC145", prev: "Previous photograph", next: "Next photograph",
  },
} as const;

// Section "Fleet" of the home page. The company flies two identical EC145s, so they are shown as one aircraft: a slideshow of real
// photographs with the details on a panel over it. The numbers come from the key facts on the Text screen (shown only when filled in)
// and the passenger count the client supplied; verified specifications from the Aircraft screen are added when there are any.
export default async function FleetShowcase({ locale }: { locale: Locale }) {
  const [cms, fleet, slots] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots()]);
  const t = text[locale];
  const aircraft = fleet.find((item) => !item.placeholder);
  const name = aircraft?.name ?? "Airbus EC145";
  const filled = (value: string, label: string): FleetFact[] => (value.trim() && label.trim() ? [{ value: value.trim(), label: label.trim() }] : []);
  const facts: FleetFact[] = [
    ...filled(cms.fact2Value, cms.fact2Label),
    { value: String(aircraft?.specificationsVerified && aircraft.seats ? aircraft.seats : 8), label: t.passengers },
    ...filled(cms.fact1Value, cms.fact1Label),
    ...filled(cms.fact4Value, cms.fact4Label),
    ...(aircraft?.specificationsVerified && aircraft.rangeKm ? [{ value: `${aircraft.rangeKm} km`, label: locale === "mn" ? "нислэгийн зай" : "range" }] : []),
    ...(aircraft?.specificationsVerified && aircraft.cruiseKmh ? [{ value: `${aircraft.cruiseKmh} km/h`, label: locale === "mn" ? "хурд" : "cruise speed" }] : []),
  ].slice(0, 4);
  return (
    <section id="fleet" className="fig-section onepage-section" aria-labelledby="fleet-title">
      <div className="fig-wrap">
        <h2 id="fleet-title" className="fig-title">{cms.fleetTitle}</h2>
        <p className="fig-lede fig-lede--wide">{cms.fleetIntro}</p>
        <FleetSlideshow
          slides={fleetGallerySlots.map((key) => photoProps(slots, key, locale))}
          kicker={t.kicker}
          name={name}
          body={t.body}
          facts={facts}
          note={t.note}
          action={{ href: `/${locale}/quote?service=charter&aircraft=${encodeURIComponent(name)}`, label: cms.fleetBookButton }}
          label={t.label}
          prevLabel={t.prev}
          nextLabel={t.next}
        />
      </div>
    </section>
  );
}
