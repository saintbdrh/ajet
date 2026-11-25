import BookingPrefillLink from "@/components/booking/BookingPrefillLink";
import BookingDialog from "@/components/booking/BookingDialog";
import { ServiceRequestDialog } from "@/components/booking/ServiceRequest";
import LakeRouteBand, { type RouteStop } from "@/components/home/LakeRouteBand";
import type { SiteText } from "@/lib/cms-fields";
import { t, type Locale } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { tourPrice, tourStops, tourVariants } from "@/lib/route-data";
import { getLakeTour } from "@/lib/routes";
import { maintenancePartners, maintenanceSchedule, maintenanceTypes, safetyMaintenanceText, type MaintenanceItem } from "@/lib/safety-maintenance";

// The parts of the Home section below the hero: the flight request form, the featured Khagiin Khar Lake charter, and Safety &
// Maintenance. (The company statistics sit between the form and the lake; see app/[locale]/page.tsx.)

const isRealPhone = (value: string) => !!value.trim() && !value.includes("[") && value.trim() !== "+976 7000 0000";

/** #booking: the nationwide, multi-stop flight request, as a pop-up (it opens from the hero bar, "Book Now" and every #booking link). */
export function BookingSection({ locale, cms }: { locale: Locale; cms: SiteText }) {
  const phone = isRealPhone(cms.contactPhone) ? contactPhones(cms.contactPhone)[0] ?? null : null;
  // The flight request (Book Now, hero bar) and the per-service requests (Services cards) are two pop-ups.
  return (
    <>
      <BookingDialog locale={locale} intro={cms.homeIntro} replyTime={cms.quoteReplyTime} phone={phone} />
      <ServiceRequestDialog locale={locale} replyTime={cms.quoteReplyTime} />
    </>
  );
}

const lakeText = {
  mn: {
    kicker: "Онцлох нислэг", title: "Хагийн Хар нуурын нислэг", route: "Чиглэл", total: "Бүтэн захиалга", capacity: "Зорчигчийн тоо", seats: "зорчигч", perPerson: "8 хүнтэй нислэгт нэг хүнд",
    body: "Улаанбаатараас хөөрч, Естийн рашаан, Минж голын орчмыг дайран уулсын дундах Хагийн Хар нуурын эрэгт газардана.",
    notice: "Захиалгаа нислэгээс дор хаяж 2–3 хоногийн өмнө баталгаажуулна уу.", cta: "Энэ нислэгийг захиалах", alt: "Хагийн Хар нуур", tour: "Хагийн Хар нуурын нислэг",
    photoAlt: "Уулын нуурын эрэгт буусан A-JET EC145",
  },
  en: {
    kicker: "Featured charter", title: "Khagiin Khar Lake Charter", route: "Route", total: "Full charter", capacity: "Passengers", seats: "passengers", perPerson: "Per person at full capacity",
    body: "Lift off from Ulaanbaatar, pass the Yestiin hot springs and the Minj River area, and land beside Khagiin Khar, a lake among the mountains.",
    notice: "Please confirm your reservation at least 2–3 days before departure.", cta: "Book this charter", alt: "Khagiin Khar Lake", tour: "Khagiin Khar Lake charter",
    photoAlt: "The A-JET EC145 landed beside a mountain lake",
  },
} as const;

const usd = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** The Khagiin Khar Lake charter, with its route, price and booking notice (price and stops from the published tour, admin: Routes). */
export async function LakeFeature({ locale }: { locale: Locale }) {
  const tour = await getLakeTour();
  const lt = lakeText[locale];
  const variants = tourVariants(tour);
  const stops = tourStops(tour, locale, variants.includes("city") ? "city" : variants[0] ?? null);
  const price = tourPrice(tour);
  const money = (value: number) => (price?.currency === "USD" ? usd(value) : `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${price?.currency ?? ""}`);
  // One of the company's own photographs per stop, chosen by the kind of place (English stop names, so it works in both languages).
  // They show the EC145 in a similar setting, not the exact place, so their descriptions do not name the place.
  const englishStops = tourStops(tour, "en", variants.includes("city") ? "city" : variants[0] ?? null);
  const stopsWithPhotos: RouteStop[] = stops.map((name, index) => ({ name, ...stopPhoto(englishStops[index] ?? "", index, stops.length, locale) }));
  const destIndex = Math.max(0, stops.findIndex((stop) => stop === lt.alt));
  return (
    <LakeRouteBand
      stops={stopsWithPhotos}
      destIndex={destIndex}
      routeLabel={lt.route}
      header={(
        <>
          <p className="eyebrow">{lt.kicker}</p>
          <h2 id="lake-title" className="fig-title">{lt.title}</h2>
          <p className="fig-lede">{lt.body}</p>
        </>
      )}
    >
      {price && (
        <dl className="fig-stats">
          <div><dd>{money(price.total)}</dd><dt>{lt.total}</dt></div>
          <div><dd>{price.party}</dd><dt>{lt.capacity}</dt></div>
          <div><dd>{money(price.perPerson)}</dd><dt>{lt.perPerson}</dt></div>
        </dl>
      )}
      <div className="lake-band__foot">
        <BookingPrefillLink className="fig-button fig-button--light"
          prefill={{ stops: [{ name: lt.alt }], roundTrip: true, note: `${lt.tour}: ${stops.join(" → ")}` }}>{lt.cta}</BookingPrefillLink>
        <p className="lake-band__notice">{lt.notice}</p>
      </div>
    </LakeRouteBand>
  );
}

const stopPhotos = {
  airportOut: { image: "/img/ajet/ec145-hangar.webp", mn: "Ангарын өмнө зогсож буй A-JET EC145", en: "The A-JET EC145 outside its hangar" },
  airportBack: { image: "/img/ajet/ec145-ub-helipad.webp", mn: "Буух талбайд буусан A-JET EC145", en: "The A-JET EC145 back on the helipad" },
  cityOut: { image: "/img/ajet/ec145-rooftop-sun.webp", mn: "Хотын дээврийн буух талбай дахь A-JET EC145", en: "The A-JET EC145 on a city rooftop helipad" },
  cityBack: { image: "/img/ajet/ec145-rooftop-clouds.webp", mn: "Хотын дээврийн буух талбай дахь A-JET EC145", en: "The A-JET EC145 on a city rooftop helipad" },
  springs: { image: "/img/ajet/ec145-forest-pad.webp", mn: "Ойт уулсын дундах A-JET EC145", en: "The A-JET EC145 among forested hills" },
  river: { image: "/img/ajet/ec145-river-valley.webp", mn: "Голын хөндий дээрх A-JET EC145", en: "The A-JET EC145 above a river valley" },
  lake: { image: "/img/ajet/ec145-alpine-lake.webp", mn: "Уулын нуурын эрэгт буусан A-JET EC145", en: "The A-JET EC145 beside a mountain lake" },
} as const;

function stopPhoto(englishName: string, index: number, count: number, locale: Locale): { image: string; alt: string } {
  const second = index > count / 2;
  const pick = /zmub|airport/i.test(englishName) ? (second ? stopPhotos.airportBack : stopPhotos.airportOut)
    : /ulaanbaatar|city/i.test(englishName) ? (second ? stopPhotos.cityBack : stopPhotos.cityOut)
    : /spring/i.test(englishName) ? stopPhotos.springs
    : /river|tuul|minj/i.test(englishName) ? stopPhotos.river
    : stopPhotos.lake;
  return { image: pick.image, alt: pick[locale] };
}

/** #safety: the safety commitment (Text screen) and maintenance partners, schedules and types (lib/safety-maintenance.ts). */
export function SafetyMaintenance({ locale, cms }: { locale: Locale; cms: SiteText }) {
  const d = t(locale);
  const st = safetyMaintenanceText[locale];
  // Clean by design: only what the operator has confirmed is shown. Named partners appear by name; their logo and description, the
  // schedules and the maintenance types appear here by themselves once lib/safety-maintenance.ts marks them confirmed.
  const partners = maintenancePartners.filter((partner) => partner.name);
  const confirmed = (items: MaintenanceItem[]) => items.filter((item) => item.status === "confirmed" && item.detail);
  const schedule = confirmed(maintenanceSchedule);
  const types = confirmed(maintenanceTypes);
  const list = (items: MaintenanceItem[]) => items.map((item) => (
    <li key={item.id}><span>{item.title[locale]}</span><small>{item.detail?.[locale]}</small></li>
  ));
  return (
    <section id="safety" className="fig-section safety-band" aria-labelledby="safety-title">
      <div className="fig-wrap">
        <div className="safety-band__intro">
          <div>
            <p className="eyebrow">{cms.safetyKicker}</p>
            <h2 id="safety-title" className="fig-title">{cms.safetyTitle}</h2>
            <p className="fig-lede">{cms.safetyIntro}</p>
          </div>
          <ul className="safety-band__checks">{d.safety.points.map((point) => <li key={point}>{point}</li>)}</ul>
        </div>

        {partners.length > 0 && (
          <div className="safety-band__partners">
            <h3 className="safety-band__title">{st.partners}</h3>
            <ul>
              {partners.map((partner) => (
                <li className="safety-partner" key={partner.id}>
                  {partner.logo && partner.name
                    ? <img className="safety-partner__logo" src={partner.logo} alt={partner.name[locale]} loading="lazy" />
                    : <span className="safety-partner__name">{partner.name?.[locale]}</span>}
                  {partner.status === "confirmed" && partner.description && <p>{partner.description[locale]}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(schedule.length > 0 || types.length > 0) && (
          <div className="safety-band__lists">
            {schedule.length > 0 && <div><h3 className="safety-band__title">{st.schedule}</h3><ul className="safety-band__items">{list(schedule)}</ul></div>}
            {types.length > 0 && <div><h3 className="safety-band__title">{st.types}</h3><ul className="safety-band__items">{list(types)}</ul></div>}
          </div>
        )}
      </div>
    </section>
  );
}
