import AircraftBand, { type AircraftSpec } from "@/components/home/AircraftBand";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import { photoOf, slotPhoto } from "@/lib/photos";
import { homeCopy } from "@/lib/home-copy";
import type { Locale } from "@/lib/i18n";

// The aircraft band of the home page (#fleet): the company's two identical EC145s shown as one aircraft (components/home/AircraftBand).
// Client-supplied facts (twin engines, 8 seats, 2 aircraft) always show; range, cruise speed and payload appear once they are entered
// and marked verified, with their source, on the admin Aircraft screen (the site never shows an unchecked figure). The labels and the
// number of helicopters are on the admin Text screen (Fleet · Aircraft). Photos: the A-JET livery edits (December 2026).
// The two photos are slots home-fleet-1 and home-fleet-2 (lib/photo-slots.ts): replace them or move their focus in the on-site editor.
const photoSlots = ["home-fleet-1", "home-fleet-2"];

export default async function FleetShowcase({ locale }: { locale: Locale }) {
  const [cms, fleet, slots] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots()]);
  const t = homeCopy[locale];
  const aircraft = fleet.find((item) => !item.placeholder);
  const verified = aircraft?.specificationsVerified ? aircraft : undefined;
  const aircraftCount = Number(cms.fleetCountValue) || 2;
  const seatsPerAircraft = aircraft?.seats ?? 8;
  const highlights: AircraftSpec[] = [
    { value: `${aircraftCount * seatsPerAircraft}`, label: locale === "mn" ? "зорчигч · нийт багтаамж" : "passengers · combined capacity" },
    { value: `${aircraftCount}`, label: locale === "mn" ? "Airbus EC145 нисдэг тэрэг" : "Airbus EC145 helicopters" },
    { value: "2", label: locale === "mn" ? "хөдөлгүүр / нисдэг тэрэг" : "engines per helicopter" },
  ];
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
      highlights={highlights}
      photos={photoSlots.map((key) => { const photo = slotPhoto(slots, key); return { src: photo.src, image: photo.image, style: photo.style, slot: key, alt: photoOf(slots, key).alt[locale] }; })}
      action={{ href: "#booking", label: cms.fleetBookButton }}
      prevLabel={t.prev}
      nextLabel={t.next}
    />
  );
}
