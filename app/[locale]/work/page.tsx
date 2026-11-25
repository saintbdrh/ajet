import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WorkSection from "@/components/sections/WorkSection";
import { isLocale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";
import { workText } from "@/lib/work-text";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: workText[locale].title, description: workText[locale].intro };
}

// Work With Us has its own page: job seekers, partners and investors, each with its own form.
export default async function Work({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ job?: string }> }) {
  const [{ locale }, { job }] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  return <WorkSection locale={locale} wantedJob={job} asPage />;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/work", await baseMetadata(props));
}
