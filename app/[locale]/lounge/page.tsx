import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LoungeSection from "@/components/sections/LoungeSection";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";

// The Lounge has its own page (About Us menu), with Merch inside it (client brief 8). The home page shows the Blog in its place.
async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.loungeTitle, description: cms.loungeStatus || undefined };
}

export default async function Lounge({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LoungeSection locale={locale} asPage />;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/lounge", await baseMetadata(props));
}
