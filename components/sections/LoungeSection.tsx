import { getMediaSlots, getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { photoProps } from "@/lib/photos";
import ShopSection from "@/components/sections/ShopSection";

// The Lounge (renamed from Sparrow, client brief 8.1): one lounge photograph and the Coming Soon message, then Merch inside it (8.2).
// It is its own page, /lounge (About Us menu); asPage makes the title the page's h1. /lounges redirects there (next.config.ts).
export default async function LoungeSection({ locale, asPage = false }: { locale: Locale; asPage?: boolean }) {
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const Title = asPage ? "h1" : "h2";
  return (
    <section id="lounge" className="fig-section onepage-section" aria-labelledby="lounge-title">
      <div className="fig-wrap">
        <Title id="lounge-title" className="fig-title">{cms.loungeTitle}</Title>
        <span className="coming-soon">{cms.loungeBadge}</span>
        {cms.loungeStatus && <p className="fig-lede">{cms.loungeStatus}</p>}
        <figure className="lounge-single">
          <img {...photoProps(slots, "lounge-1", locale)} alt={cms.loungeImage1} loading="lazy" />
          <figcaption><span>{cms.loungeImage1}</span></figcaption>
        </figure>
        <ShopSection locale={locale} />
      </div>
    </section>
  );
}
