// The company statistics on the home page (the band of figures under the aircraft), in one place.
//
// Each entry says where its figure comes from. Figures the owner edits live on the admin Text screen (key facts fact1–fact8) and
// are shown only when filled in, so a missing figure is hidden, never shown as 0. The aircraft and its seats come from the Fleet data.
import type { SiteText } from "@/lib/cms-fields";
import type { Locale, TextLocale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { loc } from "@/lib/zh";

type L = Record<TextLocale, string>;
// The figure (and, without `label`, its caption) from the Text screen.
type StatSource = { kind: "fact"; value: keyof SiteText; label?: L };

// Keep this order and these entries: the admin's saved captions are keyed by position (uiCompanyStatsN0SourceLabel…). The display
// order is `shown`. Fact 2 started as the number of helicopters; the owner may use it for any figure (the Mongolian text did, 2026-12-14).
const companyStatsConfig: { id: string; source: StatSource }[] = [
  { id: "years", source: { kind: "fact", value: "fact1Value", label: { mn: "жил үйл ажиллагаа явуулж байна", en: "Years in operation" } } },
  { id: "hours", source: { kind: "fact", value: "fact4Value", label: { mn: "нийт нислэгийн цаг", en: "Total flight hours" } } },
  { id: "helicopters", source: { kind: "fact", value: "fact2Value", label: { mn: "хоёр хөдөлгүүртэй нисдэг тэрэг", en: "Twin-engine helicopters" } } },
  // The flight record figure and its caption from the Text screen (fact 3), only when filled in.
  { id: "record", source: { kind: "fact", value: "fact3Value" } },
];
// The second row, the aircraft and its seats: both the figure and its caption are wording staff can change (on the page or the
// Text screen), so the figure is text too, not worked out from the fleet's seats.
const aircraftCaption: L = { mn: "хоёр хөдөлгүүртэй нисдэг тэрэг", en: "Twin-engine helicopter" };
const seatsCaption: L = { mn: "зорчигчийн нийт багтаамж", en: "Combined passenger capacity" };
const aircraftFigure: L = { mn: "Airbus EC145", en: "Airbus EC145" };
const seatsFigure: L = { mn: "16 зорчигч", en: "16 passengers" };

// The design's order (December 2026 frames): years, flight record and flight hours (then the owner's fourth figure) on the first row;
// the aircraft and its seats on a second row of two (`wide`).
const shown = ["years", "record", "hours", "helicopters"];

const captionOf: Partial<Record<keyof SiteText, keyof SiteText>> = { fact3Value: "fact3Label" };

/** The statistics to show, in order, with unfilled figures left out. `id`: the figure's place in the website editor's saved order
 *  (home.stats). */
export function companyStats(cms: SiteText, locale: Locale): { id: string; value: string; label: string; wide?: boolean; field?: string }[] {
  const figures = shown.flatMap((id) => {
    const { source } = companyStatsConfig.find((entry) => entry.id === id)!;
    const value = String(cms[source.value] ?? "").trim();
    const caption = loc(source.label, locale) ?? String(cms[captionOf[source.value] ?? source.value] ?? "").trim();
    return value && caption ? [{ id, value, label: caption }] : [];
  });
  return [
    ...figures,
    { id: "seats", value: loc(seatsFigure, locale), label: loc(seatsCaption, locale), wide: true },
    // "Airbus EC145" is other fields' wording too: name this one for the on-site editor (its key in "All other text").
    { id: "aircraft", value: loc(aircraftFigure, locale), label: loc(aircraftCaption, locale), wide: true, field: "uiCompanyStatsAircraftAircraftFigure" },
  ];
}

// The stat captions can be changed on the admin Text screen ("All other text"); the numbers are not wording and stay out.
registerUiText("companyStats", companyStatsConfig);
registerUiText("companyStatsAircraft", { aircraft: aircraftCaption, seats: seatsCaption, aircraftFigure, seatsFigure });
