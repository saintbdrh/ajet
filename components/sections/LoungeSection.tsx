import { getMediaSlots, getSiteText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { photoProps } from "@/lib/photos";

// Section "Lounge": one lounge photograph and the Coming Soon message, from the same text and photo the Lounge page uses.
export default async function LoungeSection({ locale }: { locale: Locale }) {
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  return (
    <section id="lounge" className="fig-section onepage-section" aria-labelledby="lounge-title">
      <div className="fig-wrap">
        <h2 id="lounge-title" className="fig-title">{cms.loungeTitle}</h2>
        <span className="coming-soon">{locale === "mn" ? "Тун удахгүй" : "Coming soon"}</span>
        {cms.loungeStatus && <p className="fig-lede">{cms.loungeStatus}</p>}
        <figure className="lounge-single">
          <img {...photoProps(slots, "lounge-1", locale)} alt={cms.loungeImage1} loading="lazy" />
          <figcaption><span>{cms.loungeImage1}</span></figcaption>
        </figure>
      </div>
    </section>
  );
}
