import { withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FleetSection from "@/components/sections/FleetSection";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).fleetTitle.replace(/\s+/g, " ") : "" };
}

export default async function Fleet({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cms = await getSiteText(locale);

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <p className="eyebrow">{cms.fleetKicker}</p>
          <h1>{cms.fleetTitle}</h1>
          <p className="lede">{cms.fleetIntro}</p>
        </div>
      </header>

      <FleetSection locale={locale} />
    </>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/fleet", await baseMetadata(props));
}
