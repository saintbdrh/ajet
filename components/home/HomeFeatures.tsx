import BookingPrefillLink from "@/components/booking/BookingPrefillLink";
import BookingDialog from "@/components/booking/BookingDialog";
import type { ExtraPhotos } from "@/components/booking/CharterBookingForm";
import type { MediaSlot } from "@/lib/media";
import { photoProps } from "@/lib/photos";
import { ServiceRequestDialog } from "@/components/booking/ServiceRequest";
import type { CharterService } from "@/lib/charter-services";
import type { SiteText } from "@/lib/cms-fields";
import { t, type Locale } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { maintenancePartners, maintenanceSchedule, maintenanceTypes, safetyMaintenanceText, type MaintenanceItem } from "@/lib/safety-maintenance";
import RollLabel from "@/components/RollLabel";

// The parts of the Home section below the hero: the flight request pop-ups, and Safety &
// Maintenance (shown on About Us).

const isRealPhone = (value: string) => !!value.trim() && !value.includes("[") && value.trim() !== "+976 7000 0000";

/** #booking: the nationwide, multi-stop flight request, as a pop-up (it opens from the hero bar, "Book Now" and every #booking link). */
export function BookingSection({ locale, cms, slots, services }: { locale: Locale; cms: SiteText; slots: readonly MediaSlot[]; services: CharterService[] }) {
  const phone = isRealPhone(cms.contactPhone) ? contactPhones(cms.contactPhone)[0] ?? null : null;
  // The extras cards reuse the request-card photos (admin Photos: "choice-*"), so one upload changes both places.
  // (The ids are listed here because a server component cannot read values from the "use client" form module, only its types.)
  const extraPhotos = Object.fromEntries((["catering", "transfers", "camper", "photography"] as const).map((id) => [id, photoProps(slots, `choice-${id}`, locale)])) as ExtraPhotos;
  // The flight request (Book Now, hero bar) and the per-service requests (Services cards) are two pop-ups.
  return (
    <>
      <BookingDialog locale={locale} intro={cms.homeIntro} replyTime={cms.quoteReplyTime} phone={phone} extraPhotos={extraPhotos} />
      <ServiceRequestDialog locale={locale} replyTime={cms.quoteReplyTime} services={services} />
    </>
  );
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
        {/* The heading spans the full width (one line, like the other sections); the intro and the checks sit side by side under it. */}
        <div className="section-head">
          <p className="eyebrow">{cms.safetyKicker}</p>
          <h2 id="safety-title" className="fig-title">{cms.safetyTitle}</h2>
        </div>
        <div className="safety-band__intro">
          <p className="fig-lede">{cms.safetyIntro}</p>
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
