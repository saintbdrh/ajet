import FleetSlideshow, { type FleetFact } from "@/components/home/FleetSlideshow";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { fleetGallerySlots, photoProps } from "@/lib/photos";

const text = {
  mn: {
    engines: "Хөдөлгүүр", seats: "Зорчигчийн суудал", fleet: "Нисдэг тэрэг паркт",
    range: "Нислэгийн зай", cruise: "Аялах хурд", payload: "Ачааны даац",
    label: "EC145 нисдэг тэрэгний зургууд", prev: "Өмнөх зураг", next: "Дараах зураг",
  },
  en: {
    engines: "Engines", seats: "Passenger seats", fleet: "Helicopters in the fleet",
    range: "Range", cruise: "Cruise speed", payload: "Payload",
    label: "Photographs of the EC145", prev: "Previous photograph", next: "Next photograph",
  },
} as const;

// Section "Fleet" of the home page: only the photo slideshow of the company's two identical EC145s, with the aircraft's technical
// details on it. Client-supplied facts (twin engines, 8 seats, 2 aircraft) always show; range, cruise speed and payload appear once
// they are entered and marked verified, with their source, on the admin Aircraft screen (the site never shows an unchecked figure).
export default async function FleetShowcase({ locale }: { locale: Locale }) {
  const [cms, fleet, slots] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots()]);
  const t = text[locale];
  const aircraft = fleet.find((item) => !item.placeholder);
  const verified = aircraft?.specificationsVerified ? aircraft : undefined;
  const facts: FleetFact[] = [
    { value: "2", label: t.engines },
    { value: String(verified?.seats ?? 8), label: t.seats },
    { value: "2", label: t.fleet },
    ...(verified?.rangeKm ? [{ value: `${verified.rangeKm} km`, label: t.range }] : []),
    ...(verified?.cruiseKmh ? [{ value: `${verified.cruiseKmh} km/h`, label: t.cruise }] : []),
    ...(verified?.payloadKg ? [{ value: `${verified.payloadKg} kg`, label: t.payload }] : []),
  ];
  return (
    <section id="fleet" className="fig-section onepage-section" aria-labelledby="fleet-title">
      <div className="fig-wrap">
        {/* No visible heading (the menu already names the section); screen readers still get one. */}
        <h2 id="fleet-title" className="sr-only">{cms.fleetTitle}</h2>
        <FleetSlideshow
          slides={fleetGallerySlots.map((key) => photoProps(slots, key, locale))}
          name={aircraft?.name ?? "Airbus EC145"}
          facts={facts}
          action={{ href: "#booking", label: cms.fleetBookButton }}
          label={t.label}
          prevLabel={t.prev}
          nextLabel={t.next}
        />
      </div>
    </section>
  );
}
