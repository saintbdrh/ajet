// The company statistics on the home page (the black band with the big serif figures), in one place.
//
// Each entry says where its figure comes from. Figures the owner edits live on the admin Text screen (key facts fact1–fact8) and
// are shown only when filled in, so a missing figure is hidden, never shown as 0. Fixed figures here are facts of the site itself
// (the number of charter services, the provinces in the booking selector) or the client-supplied cabin size.
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { mongoliaLocations } from "@/lib/mongolia-locations";
import { registerUiText } from "@/lib/ui-text-registry";

type L = Record<Locale, string>;
type StatSource =
  | { kind: "fact"; value: keyof SiteText; label?: L }   // the figure (and, without `label`, its caption) from the Text screen
  | { kind: "fixed"; value: L; label: L };

const aimagCount = String(mongoliaLocations.filter((area) => area.kind === "aimag").length);

// The figures, in this order (client's choice): years, flight hours, helicopters, flight record, provinces. Only the first four filled-in
// ones show (MAX_COMPANY_STATS), so the provinces figure appears once the flight record is left blank.
export const companyStatsConfig: { id: string; source: StatSource }[] = [
  { id: "years", source: { kind: "fact", value: "fact1Value", label: { mn: "жил үйл ажиллагаа явуулж байна", en: "Years in operation" } } },
  { id: "hours", source: { kind: "fact", value: "fact4Value", label: { mn: "нийт нислэгийн цаг", en: "Total flight hours" } } },
  { id: "helicopters", source: { kind: "fact", value: "fact2Value", label: { mn: "хоёр хөдөлгүүртэй нисдэг тэрэг", en: "Twin-engine helicopters" } } },
  // The flight record figure and its caption from the Text screen (fact 3), only when filled in.
  { id: "record", source: { kind: "fact", value: "fact3Value" } },
  // Geographic reach of the booking selector, not a claim that every province is served: the team confirms each route.
  { id: "provinces", source: { kind: "fixed", value: { mn: aimagCount, en: aimagCount }, label: { mn: "аймгаас нислэг хүсэх боломжтой", en: "Provinces you can fly from" } } },
];

const captionOf: Partial<Record<keyof SiteText, keyof SiteText>> = { fact3Value: "fact3Label" };

/** At most this many figures show (December 2026): a band of five read as filler. The first four filled-in ones, in order. */
export const MAX_COMPANY_STATS = 4;

/** The statistics to show, in order, with unfilled figures left out. */
export function companyStats(cms: SiteText, locale: Locale): { value: string; label: string }[] {
  return companyStatsConfig.flatMap(({ source }) => {
    if (source.kind === "fixed") return [{ value: source.value[locale], label: source.label[locale] }];
    const value = String(cms[source.value] ?? "").trim();
    const caption = source.label?.[locale] ?? String(cms[captionOf[source.value] ?? source.value] ?? "").trim();
    return value && caption ? [{ value, label: caption }] : [];
  }).slice(0, MAX_COMPANY_STATS);
}

// The stat captions can be changed on the admin Text screen ("All other text"); the numbers are not wording and stay out.
registerUiText("companyStats", companyStatsConfig);
