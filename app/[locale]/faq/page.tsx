import JsonLd from "@/components/JsonLd";
import { faqJsonLd, withSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteText } from "@/lib/content";
import { isLocale } from "@/lib/i18n";

async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: isLocale(locale) ? (await getSiteText(locale)).faqTitle : "" };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const cms = await getSiteText(locale);
  const faq = {
    kicker: cms.faqKicker,
    title: cms.faqTitle,
    items: [
      [cms.faq1Question, cms.faq1Answer],
      [cms.faq2Question, cms.faq2Answer],
      [cms.faq3Question, cms.faq3Answer],
      [cms.faq4Question, cms.faq4Answer],
    ] as [string, string][],
  };

  return (
    <section className="home-faq-page" aria-labelledby="faq-title">
      <JsonLd data={faqJsonLd(faq.items)} />
      <header className="home-faq-page__heading">
        <p className="eyebrow">{faq.kicker}</p>
        <h1 id="faq-title">{faq.title}</h1>
      </header>
      <div className="home-faq-page__items">
        {faq.items.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/faq", await baseMetadata(props));
}
