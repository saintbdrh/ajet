// Licensed landscape photography from Wikimedia Commons, stored in public/img/places.
// Every photo must keep its author, licence and source here; the footer lists them.
import type { Locale } from "./i18n";

export type PlacePhoto = {
  src: string;
  alt: Record<Locale, string>;
  author: string;
  license: string;
  source: string;
};

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`;

export const placePhotos = {
  tereljValley: {
    src: "/img/places/terelj-valley.webp",
    alt: { mn: "Горхи-Тэрэлжийн ойт хөндий, уулс", en: "Forested valley and mountains in Gorkhi-Terelj National Park" },
    author: "Chongkian", license: "CC BY-SA 4.0", source: commons("Gorkhi-Terelj National Park.jpg"),
  },
  orkhonValley: {
    src: "/img/places/orkhon-valley.webp",
    alt: { mn: "Орхоны хөндийн гол, тал нутаг", en: "The Orkhon River winding through its valley" },
    author: "Jonashtand", license: "CC BY-SA 4.0", source: commons("202408 Orkhon Valley 01.jpg"),
  },
  khongorynEls: {
    src: "/img/places/khongoryn-els.webp",
    alt: { mn: "Говийн Хонгорын элс, ар талд нь уулс", en: "The Khongoryn Els dunes in the Gobi with mountains behind" },
    author: "Bernard Gagnon", license: "CC0", source: commons("Khongoryn Els 04.jpg"),
  },
  khuvsgulShore: {
    src: "/img/places/khuvsgul-shore.webp",
    alt: { mn: "Хөвсгөл нуурын эрэг, шинэсэн ой", en: "Larch forest on the shore of Lake Khövsgöl" },
    author: "Bernard Gagnon", license: "CC0", source: commons("Lake Khövsgöl, Mongolia.jpg"),
  },
  tereljRocks: {
    src: "/img/places/terelj-rocks.webp",
    alt: { mn: "Тэрэлжийн хадат уулс, гэр бааз", en: "Granite outcrops above a ger camp in Terelj" },
    author: "Marcin Konsek", license: "CC BY-SA 4.0", source: commons("Krajobraz w Parku Narodowym Gorchi-Tereldż 56.JPG"),
  },
  airport: {
    src: "/img/places/airport.webp",
    alt: { mn: "Чингис хаан олон улсын нисэх буудал", en: "Chinggis Khaan International Airport terminal" },
    author: "Chinneeb", license: "CC BY-SA 4.0", source: commons("Chinggis Khaan International Airport from carpark.jpg"),
  },
  steppeNorth: {
    src: "/img/places/steppe-north.webp",
    alt: { mn: "Хойд Монголын ногоон тал, толгод", en: "Green steppe and hills in northern Mongolia" },
    author: "Richard Mortel", license: "CC BY 2.0", source: commons("Landscape near Jargalant in northern Mongolia 2018 02.jpg"),
  },
  ulaanbaatar: {
    src: "/img/places/ulaanbaatar.webp",
    alt: { mn: "Улаанбаатар хотын төв", en: "Central Ulaanbaatar" },
    author: "Alexkom000", license: "CC BY 4.0", source: commons("2024-10-18 Ulaanbaatar 1.jpg"),
  },
} satisfies Record<string, PlacePhoto>;

export const heroPhotos: PlacePhoto[] = [placePhotos.tereljValley, placePhotos.orkhonValley, placePhotos.khongorynEls, placePhotos.khuvsgulShore];

/** Footer credit entries: [text, url]. */
export const placePhotoCredits: [string, string][] = Object.values(placePhotos).map((photo) => [`${photo.author} (${photo.license})`, photo.source]);
