import { getMediaSlots, getSiteText, mediaUrl } from "@/lib/content";
import type { Locale } from "@/lib/i18n";

// Section "About us" of the home page: the same title, text and company photograph as the About page (all editable on the Text and
// photo screens), without its extra blocks.
export default async function AboutSection({ locale }: { locale: Locale }) {
  const [cms, slots] = await Promise.all([getSiteText(locale), getMediaSlots()]);
  const photo = slots.find((item) => item.key === "corporate");
  return (
    <section id="about" className="fig-section onepage-section" aria-labelledby="about-title">
      <div className="fig-wrap about-block">
        <div className="about-block__copy">
          <h2 id="about-title" className="fig-title">{cms.aboutTitle}</h2>
          <p className="fig-lede">{cms.aboutIntro}</p>
          <p>{cms.aboutBody}</p>
        </div>
        {photo && (
          <img className="about-block__image" src={mediaUrl(photo.imageKey)} alt={photo.alt[locale]} width="1200" height="800" loading="lazy"
            style={{ objectPosition: `${photo.focalX}% ${photo.focalY}%` }} />
        )}
      </div>
    </section>
  );
}
