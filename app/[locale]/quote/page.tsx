import SlotImage from "@/components/SlotImage";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tourEnquiry } from "@/lib/route-data";
import { getLakeTour, getLandingSites, getReferencePlaces } from "@/lib/routes";
import { plannerEnquiry, plannerPlaces } from "@/lib/planner";
import { allAreaPoints } from "@/lib/place-points";
import { isRequestServiceId } from "@/lib/journey";
import BookingPage from "@/components/booking/BookingPage";
import QuoteForm from "@/components/QuoteForm";
import { expressItinerary, experienceCopy } from "@/lib/experiences";
import { getDestinations, getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import { photoProps } from "@/lib/photos";
import { isLocale, t } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { journeyEnquiry } from "@/lib/communication";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).quoteTitle : "" };
}

export default async function Quote({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, dest, fleet, slots, sites, lakeTour, referenceBase] = await Promise.all([getSiteText(locale), getDestinations(), getFleet(), getMediaSlots(), getLandingSites(), getLakeTour(), getReferencePlaces()]);
  const places = plannerPlaces(locale, dest, referenceBase);
  const d = t(locale);
  const query = await searchParams;
  const route = query.service === "airport-express" ? expressItinerary(locale, typeof query.site === "string" ? query.site : "", typeof query.direction === "string" ? query.direction : "", sites) : undefined;
  const plannedBase = query.service === "charter" ? plannerEnquiry(query, locale, fleet.filter((a) => !a.placeholder)) : undefined;
  // The booking bar adds its extra choices (time of day, return date, children, bags) as one short note.
  const extraNote = typeof query.extra === "string" ? query.extra.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 300) : "";
  const plannedRoute = plannedBase && extraNote ? { ...plannedBase, notes: `${plannedBase.notes}\n${extraNote}` } : plannedBase;
  const lake = query.tour === lakeTour.id && query.service === "charter" ? tourEnquiry(lakeTour, locale, cms.lakeTitle, query.via) : undefined;
  const requestedDestination = typeof query.destination === "string"
    ? query.destination.replace(/[\u0000-\u001f]/g, "").trim()
    : "";
  const destinationRoute = requestedDestination.length >= 2 && requestedDestination.length <= 120
    ? { from: "", to: requestedDestination }
    : undefined;
  const initialService = isRequestServiceId(query.service) ? query.service : "charter";
  const initialExtras = query.extras === "transfers" ? ["transfers" as const] : [];
  const journeyNotes = initialService === "charter" ? journeyEnquiry(query.journey, locale) : undefined;
  const journey = journeyNotes ? { from: "", to: "", ...journeyNotes } : undefined;
  const phone = cms.contactPhone.trim();
  const showPhone = !!phone && !phone.includes("[");

  // A plain charter request uses the booking page from the Claude Design canvas (booking bar, your details, trip summary). The other
  // services, the airport express, the lake tour and the audience journeys keep the step form, which asks their own questions; so does a
  // planner route whose points are not in the place list or an aimag or soum (a custom map point), so nothing chosen on the map is lost.
  const knownNames = new Set([...places, ...allAreaPoints(locale)].map((place) => place.name));
  const knownPlace = (name?: string) => !name || knownNames.has(name);
  const bookingInitial = plannedRoute
    ? { from: plannedRoute.from, to: plannedRoute.to, date: plannedRoute.date, roundTrip: plannedRoute.roundTrip, pax: Number(plannedRoute.pax) || undefined }
    : destinationRoute ? { to: destinationRoute.to } : undefined;
  const useBookingPage = initialService === "charter" && !route && !lake && !journey && initialExtras.length === 0
    && (!plannedRoute || (knownPlace(plannedRoute.from) && knownPlace(plannedRoute.to)))
    && (!destinationRoute || knownPlace(destinationRoute.to));

  return (
    <>
      <header className="pagehead pagehead--quote" id="estimate">
        <div className="wrap">
          <p className="eyebrow">{cms.ctaKicker}</p>
          <h1>{cms.quoteTitle}</h1>
          <p className="lede">{cms.ctaSub}</p>
        </div>
      </header>

      {useBookingPage ? (
        <section className="section section--booking">
          <div className="wrap">
            <BookingPage locale={locale} places={places} initial={bookingInitial} replyTime={cms.quoteReplyTime} phone={showPhone ? contactPhones(phone)[0] ?? null : null}
              extraPhotos={Object.fromEntries((["catering", "transfers", "camper", "photography"] as const).map((id) => [id, photoProps(slots, `choice-${id}`, locale)]))} />
          </div>
        </section>
      ) : (
      <section className="section">
        <div className="wrap quote__grid">
          <aside className="quote__aside">
            <SlotImage className="quote-portrait" slots={slots} slot="quote-side" locale={locale} width="1333" height="1030" />
            <p className="eyebrow">{cms.requestsTitle}</p>
            <p className="lede">{cms.requestsBody}</p>
            {showPhone && phone && (
              <p className="quote__phone">
                <span>{cms.heroPhone}</span>
                {contactPhones(phone).map((item) => <a key={item.href} className="fig-button fig-button--outline" href={item.href}>{item.label}</a>)}
              </p>
            )}
          </aside>

          <div className="quote__form">
            <QuoteForm
              initialService={initialService}
              initialExtras={initialExtras}
              d={d.form}
              serviceNames={{ charter: cms.serviceCharterName, catering: cms.serviceCateringName, photography: cms.servicePhotographyName }}
              locale={locale}
              replyTime={cms.quoteReplyTime}
              initialRoute={route ? { ...route, notes: experienceCopy[locale].expressName } : lake ?? plannedRoute ?? (destinationRoute ? { ...journey, ...destinationRoute } : journey)}
              places={[...new Set([...dest.map((p) => p.name[locale]), experienceCopy[locale].airport, ...sites.map((p) => p[locale])])]}
              aircraft={fleet.filter((item) => !item.placeholder).map((item) => item.name)}
              photos={{
                charter: photoProps(slots, "choice-charter", locale),
                catering: photoProps(slots, "choice-catering", locale),
                photography: photoProps(slots, "choice-photography", locale),
                vehicle: photoProps(slots, "choice-vehicle", locale),
                transfers: photoProps(slots, "choice-transfers", locale),
                camper: photoProps(slots, "choice-camper", locale),
              }}
            />
            <p className="note note--block">{d.foot.note}</p>
          </div>
        </div>
      </section>
      )}
    </>
  );
}
