import { notFound, permanentRedirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";

// The airport flight now has its page with the other services (/services/airport-express, components/sections/CharterServicePage).
// The older stand-alone page, its form and its Text fields were retired in December 2026; old links land on the service page.
export default async function AirportExpressPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  permanentRedirect(`/${locale}/services/airport-express`);
}
