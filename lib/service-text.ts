// The three main services with their editable names and descriptions applied.
// Images, alt text and ids stay in lib/journey.ts.
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { journeyCopy, type ServiceId } from "@/lib/journey";

export type ServiceText = Pick<SiteText,
  | "serviceCharterName" | "serviceCharterBody" | "serviceCharterDetail"
  | "serviceCateringName" | "serviceCateringBody" | "serviceCateringDetail"
  | "servicePhotographyName" | "servicePhotographyBody" | "servicePhotographyDetail">;

export function serviceCopy(id: ServiceId, cms: ServiceText) {
  if (id === "charter") return { name: cms.serviceCharterName, body: cms.serviceCharterBody, detail: cms.serviceCharterDetail };
  if (id === "catering") return { name: cms.serviceCateringName, body: cms.serviceCateringBody, detail: cms.serviceCateringDetail };
  return { name: cms.servicePhotographyName, body: cms.servicePhotographyBody, detail: cms.servicePhotographyDetail };
}

export function serviceCards(locale: Locale, cms: ServiceText) {
  return journeyCopy[locale].services.map((service) => ({ ...service, ...serviceCopy(service.id, cms) }));
}
