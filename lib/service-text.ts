// The three main services with their editable names and descriptions applied.
// Images, alt text and ids stay in lib/journey.ts.
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { journeyCopy, type ServiceId } from "@/lib/journey";
import { mediaUrl, slotStill, type MediaSlot } from "@/lib/media";
import { photoOf } from "@/lib/photos";

export type ServiceText = Pick<SiteText,
  | "serviceCharterName" | "serviceCharterBody" | "serviceCharterDetail"
  | "serviceCateringName" | "serviceCateringBody" | "serviceCateringDetail"
  | "servicePhotographyName" | "servicePhotographyBody" | "servicePhotographyDetail">;

export function serviceCopy(id: ServiceId, cms: ServiceText) {
  if (id === "charter") return { name: cms.serviceCharterName, body: cms.serviceCharterBody, detail: cms.serviceCharterDetail };
  if (id === "catering") return { name: cms.serviceCateringName, body: cms.serviceCateringBody, detail: cms.serviceCateringDetail };
  return { name: cms.servicePhotographyName, body: cms.servicePhotographyBody, detail: cms.servicePhotographyDetail };
}

/** The three service cards. `slots` supplies each card's editable photo (slot service-<id>); without it the built-in photo is used. */
export function serviceCards(locale: Locale, cms: ServiceText, slots: readonly MediaSlot[] = []) {
  return journeyCopy[locale].services.map((service) => {
    const photo = photoOf(slots, `service-${service.id}`);
    return { ...service, ...serviceCopy(service.id, cms), image: mediaUrl(slotStill(photo)), alt: photo.alt[locale], slot: photo.key, position: `${photo.focalX}% ${photo.focalY}%` };
  });
}
