import type { Locale } from "@/lib/i18n";
import { heroPhotos } from "@/lib/place-photos";

/** Home hero background: Mongolian landscapes that slowly crossfade (CSS only; still under reduced motion). */
export default function HeroPhotos({ locale }: { locale: Locale }) {
  return (
    <div className="hero-photos">
      {heroPhotos.map((photo, index) => (
        <img
          key={photo.src}
          src={photo.src}
          alt={index === 0 ? photo.alt[locale] : ""}
          aria-hidden={index === 0 ? undefined : true}
          width="2000"
          height="1300"
          fetchPriority={index === 0 ? "high" : "low"}
          decoding="async"
          style={{ animationDelay: `${index * 7 - heroPhotos.length * 7}s` }}
        />
      ))}
    </div>
  );
}
