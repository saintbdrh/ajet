import { notFound, permanentRedirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";

// The hunting trip charter now has its page with the other services (/services/hunting, components/sections/CharterServicePage),
// with the client's wording in lib/charter-services.ts. Old links to /hunting land there.
export default async function HuntingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  permanentRedirect(`/${locale}/services/hunting`);
}
