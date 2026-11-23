import SlotImage from "@/components/SlotImage";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tourEnquiry } from "@/lib/route-data";
import { getLakeTour, getLandingSites } from "@/lib/routes";
import { plannerEnquiry } from "@/lib/planner";
import { isRequestServiceId } from "@/lib/journey";
import QuoteForm, { type ChoicePhoto } from "@/components/QuoteForm";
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
  const [cms, dest, fleet, slots, sites, lakeTour] = await Promise.all([getSiteText(locale), getDestinations(), getFleet(), getMediaSlots(), getLandingSites(), getLakeTour()]);
  const d = t(locale);
  const query = await searchParams;
  const route = query.service === "airport-express" ? expressItinerary(locale, typeof query.site === "string" ? query.site : "", typeof query.direction === "string" ? query.direction : "", sites) : undefined;
  const plannedRoute = query.service === "charter" ? plannerEnquiry(query, locale, fleet.filter((a) => !a.placeholder)) : undefined;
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

  return (
    <>
      <header className="pagehead pagehead--quote" id="estimate">
        <div className="wrap">
          <p className="eyebrow">{cms.ctaKicker}</p>
          <h1>{cms.quoteTitle}</h1>
          <p className="lede">{cms.ctaSub}</p>
        </div>
      </header>

      <section className="section">
        <div className="wrap quote__grid">
          <aside className="quote__aside">
            <SlotImage className="quote-portrait" slots={slots} slot="quote-side" locale={locale} width="1333" height="1030" />
            <p className="eyebrow">{cms.requestsTitle}</p>
            <p className="lede">{cms.requestsBody}</p>
            {showPhone && phone && (
              <p className="quote__phone">
                <span>{cms.heroPhone}</span>
                {contactPhones(phone).map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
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
              photos={Object.fromEntries(["charter", "catering", "photography", "vehicle", "transfers"].map((id) => [id, photoProps(slots, `choice-${id}`, locale)])) as Record<"charter" | "catering" | "photography" | "vehicle" | "transfers", ChoicePhoto>}
            />
            <p className="note note--block">{d.foot.note}</p>
          </div>
        </div>
      </section>
    </>
  );
}
