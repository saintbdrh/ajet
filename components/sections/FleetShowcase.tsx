import AircraftBand, { type AircraftHighlight, type AircraftSpec } from "@/components/home/AircraftBand";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import { photoOf, slotPhoto } from "@/lib/photos";
import { homeCopy } from "@/lib/home-copy";
import type { Locale } from "@/lib/i18n";
import { getLayout } from "@/lib/layout";
import { getHomeCards } from "@/lib/home-cards-store";
import { applyOrder } from "@/lib/layout-order";
import { loc } from "@/lib/zh";

// The aircraft band of the home page (#fleet): the company's two identical EC145s shown as one aircraft (components/home/AircraftBand).
// The panel's figures are the owner's (December 2026): seats, cruise speed, range and engines, each one wording staff can type over
// on the page or the Text screen ("All other text", home). A payload appears once it is entered and marked verified, with its
// source, on the admin Aircraft screen. The labels and the number of helicopters are on the admin Text screen (Fleet · Aircraft).
// Photos: the lake photo first, then the cabin and close views (23 December 2026). They are slots home-fleet-1, -2, -4 and -5
// (lib/photo-slots.ts; the hangar photo, home-fleet-3, was taken out the same day): replace them or move their focus in the on-site editor.
const photoSlots = ["home-fleet-1", "home-fleet-2", "home-fleet-4", "home-fleet-5"];

export default async function FleetShowcase({ locale }: { locale: Locale }) {
  const [cms, fleet, slots, layout, cards] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots(), getLayout(), getHomeCards()]);
  const t = homeCopy[locale];
  const aircraft = fleet.find((item) => !item.placeholder);
  const verified = aircraft?.specificationsVerified ? aircraft : undefined;
  const aircraftCount = Number(cms.fleetCountValue) || 2;
  const seatsPerAircraft = aircraft?.seats ?? 8;
  // The first panel's facts: the built-in three, then the ones staff added, in the order an editor chose (layout scope fleet.highlights).
  const highlights = applyOrder<AircraftHighlight>([
    { id: "capacity", value: `${seatsPerAircraft}`, label: t.combinedCapacity },
    { id: "helicopters", value: `${aircraftCount}`, label: t.helicopterCount },
    { id: "engines", value: "2", label: t.enginesPerHelicopter },
    ...cards.highlights.map(({ id, content }) => ({ id, value: content.value, label: loc(content.label, locale) })),
  ], layout.orders["fleet.highlights"], (item) => item.id, layout.hidden["fleet.highlights"]);
  const specs: AircraftSpec[] = [
    { label: cms.fleetSeatsLabel, value: t.specSeats },
    { label: cms.fleetCruiseLabel, value: t.specCruise },
    { label: cms.fleetRangeLabel, value: t.specRange },
    { label: cms.fleetEnginesLabel, value: t.engines },
    ...(verified?.payloadKg ? [{ label: cms.fleetPayloadLabel, value: `${verified.payloadKg} kg` }] : []),
  ];
  return (
    <AircraftBand
      title={cms.fleetTitle}
      name={t.fleetName}
      intro={t.aircraftIntro}
      specs={specs}
      highlights={highlights}
      photos={photoSlots.map((key) => { const photo = slotPhoto(slots, key); return { src: photo.src, image: photo.image, style: photo.style, slot: key, alt: loc(photoOf(slots, key).alt, locale) }; })}
      action={{ href: "#booking", label: cms.fleetBookButton }}
      prevLabel={t.prev}
      nextLabel={t.next}
    />
  );
}
