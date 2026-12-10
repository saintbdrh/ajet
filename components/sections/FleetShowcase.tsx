import AircraftBand, { type AircraftSpec } from "@/components/home/AircraftBand";
import { getFleet, getSiteText } from "@/lib/content";
import { homeCopy } from "@/lib/home-copy";
import type { Locale } from "@/lib/i18n";

// The aircraft band of the home page (#fleet): the company's two identical EC145s shown as one aircraft (components/home/AircraftBand).
// Client-supplied facts (twin engines, 8 seats, 2 aircraft) always show; range, cruise speed and payload appear once they are entered
// and marked verified, with their source, on the admin Aircraft screen (the site never shows an unchecked figure). The labels and the
// number of helicopters are on the admin Text screen (Fleet · Aircraft). Photos: the A-JET livery edits (December 2026).
const photos = [
  { src: "/img/ajet/ec145-steppe-storm.webp", alt: { mn: "Шуурганы өмнөх тал нутагт буусан A-JET EC145", en: "The A-JET EC145 on the steppe under a storm sky" } },
  { src: "/img/ajet/ec145-lakeshore-rocks.webp", alt: { mn: "Нуурын хадан эрэгт буусан A-JET EC145", en: "The A-JET EC145 on a rocky lakeshore" } },
];

export default async function FleetShowcase({ locale }: { locale: Locale }) {
  const [cms, fleet] = await Promise.all([getSiteText(locale), getFleet()]);
  const t = homeCopy[locale];
  const aircraft = fleet.find((item) => !item.placeholder);
  const verified = aircraft?.specificationsVerified ? aircraft : undefined;
  const specs: AircraftSpec[] = [
    { label: cms.fleetSeatsLabel, value: `${verified?.seats ?? 8} ${t.passengers}` },
    { label: cms.fleetEnginesLabel, value: t.engines },
    ...(cms.fleetCountValue ? [{ label: cms.fleetCountLabel, value: cms.fleetCountValue }] : []),
    ...(verified?.cruiseKmh ? [{ label: cms.fleetCruiseLabel, value: `${verified.cruiseKmh} km/h` }] : []),
    ...(verified?.rangeKm ? [{ label: cms.fleetRangeLabel, value: `${verified.rangeKm} km` }] : []),
    ...(verified?.payloadKg ? [{ label: cms.fleetPayloadLabel, value: `${verified.payloadKg} kg` }] : []),
  ];
  return (
    <AircraftBand
      title={cms.fleetTitle}
      name={aircraft?.name ?? "Airbus EC145"}
      intro={t.aircraftIntro}
      specs={specs}
      photos={photos.map((photo) => ({ src: photo.src, alt: photo.alt[locale] }))}
      action={{ href: "#booking", label: cms.fleetBookButton }}
      prevLabel={t.prev}
      nextLabel={t.next}
    />
  );
}
