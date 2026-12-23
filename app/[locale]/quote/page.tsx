import SlotImage from "@/components/SlotImage";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RequestForm, { type BookingPrefill } from "@/components/booking/RequestForm";
import { tourEnquiry } from "@/lib/route-data";
import { getLakeTour } from "@/lib/routes";
import { plannerEnquiry } from "@/lib/planner";
import { isCharterServiceId } from "@/lib/charter-services";
import { getCharterServices } from "@/lib/charter-services-store";
import { getFleet, getMediaSlots, getSiteText } from "@/lib/content";
import { photoProps } from "@/lib/photos";
import { isLocale, t } from "@/lib/i18n";
import { contactPhones } from "@/lib/phone";
import { journeyEnquiry } from "@/lib/communication";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).quoteTitle : "" };
}

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

export default async function Quote({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, fleet, slots, lakeTour, services] = await Promise.all([getSiteText(locale), getFleet(), getMediaSlots(), getLakeTour(), getCharterServices()]);
  const query = await searchParams;
  const phone = cms.contactPhone.trim();
  const showPhone = !!phone && !phone.includes("[");

  // The same request form as the pop-up (components/booking/RequestForm.tsx), filled in from the link that led here: a route from the
  // journey planner or the booking bar, the lake tour, a destination, a service, or one of the audience journeys.
  const planned = query.service === "charter" ? plannerEnquiry(query, locale, fleet.filter((a) => !a.placeholder)) : undefined;
  const lake = query.tour === lakeTour.id ? tourEnquiry(lakeTour, locale, cms.lakeTitle, query.via) : undefined;
  const route = planned ?? lake;
  const destination = clean(query.destination, 120);
  const note = [route?.notes, journeyEnquiry(query.journey, locale)?.notes, clean(query.extra, 300)].filter(Boolean).join("\n");
  const initial: BookingPrefill = {
    service: isCharterServiceId(query.service) ? query.service : "charter",
    departure: route ? { id: "from", type: "custom", locationName: route.from.slice(0, 120) } : undefined,
    stops: route ? [{ name: route.to }] : destination.length >= 2 ? [{ name: destination }] : undefined,
    date: planned?.date, time: planned?.time, pax: planned ? Number(planned.pax) || undefined : undefined,
    // The old car service's links (removed 23 December 2026) ask for the private transfer extra.
    extras: query.extras === "transfers" || query.service === "guest-transfers" ? ["transfers"] : undefined, note: note || undefined,
  };

  return (
    <>
      <header className="pagehead pagehead--quote" id="estimate">
        <div className="wrap">
          <p className="eyebrow">{cms.ctaKicker}</p>
          <h1>{cms.quoteTitle}</h1>
          <p className="lede">{cms.ctaSub}</p>
        </div>
      </header>

      <section className="section section--booking">
        <div className="wrap quote__grid">
          <aside className="quote__aside">
            <SlotImage className="quote-portrait" slots={slots} slot="quote-side" locale={locale} width="1333" height="1030" />
            <p className="eyebrow">{cms.requestsTitle}</p>
            <p className="lede">{cms.requestsBody}</p>
            {showPhone && (
              <p className="quote__phone">
                <span>{cms.heroPhone}</span>
                {contactPhones(phone).map((item) => <a key={item.href} className="fig-button fig-button--outline" href={item.href}>{item.label}</a>)}
              </p>
            )}
          </aside>

          <div className="quote__form">
            <RequestForm locale={locale} replyTime={cms.quoteReplyTime} services={services} initial={initial}
              extraPhotos={Object.fromEntries((["catering", "transfers", "camper", "photography"] as const).map((id) => [id, photoProps(slots, `choice-${id}`, locale)]))} />
            <p className="note note--block">{t(locale).foot.note}</p>
          </div>
        </div>
      </section>
    </>
  );
}
