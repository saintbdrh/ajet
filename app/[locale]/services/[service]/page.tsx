import JsonLd from "@/components/JsonLd";
import { serviceJsonLd, withSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { getMediaSlots, getSiteText } from "@/lib/content";
import { BookingSection } from "@/components/home/HomeFeatures";
import CharterServicePage from "@/components/sections/CharterServicePage";
import { charterServices, hasServicePage } from "@/lib/charter-services";
import { getCharterServices } from "@/lib/charter-services-store";

// One page per service of the home page's Services section (/services/airport-express, /services/hunting, ...), with the wording
// saved on the admin Services screen. A hidden service has no page. The older /services pages redirect (next.config.ts).
type Props = { params: Promise<{ locale: string; service: string }> };

export function generateStaticParams() {
  return charterServices.filter(hasServicePage).map((item) => ({ service: item.id }));
}

const shown = async (id: string) => {
  const services = await getCharterServices();
  return { services, service: services.find((item) => item.id === id) };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, service: id } = await params;
  if (!isLocale(locale)) return {};
  const { service } = await shown(id);
  const base: Metadata = service ? { title: service.details?.heading?.[locale] ?? service.title[locale], description: service.body[locale] } : {};
  return withSeo(locale, `/services/${id}`, base);
}

export default async function Service({ params }: Props) {
  const { locale, service: id } = await params;
  if (!isLocale(locale)) notFound();
  const [{ services, service }, cms, slots] = await Promise.all([shown(id), getSiteText(locale), getMediaSlots()]);
  if (!service) notFound();
  return (
    <>
      <JsonLd data={serviceJsonLd(locale, service.title[locale], service.body[locale])} />
      <CharterServicePage locale={locale} service={service} services={services.filter(hasServicePage)} cms={cms} />
      <BookingSection locale={locale} cms={cms} slots={slots} services={services} />
    </>
  );
}
