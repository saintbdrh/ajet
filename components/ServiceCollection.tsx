import Link from "next/link";
import ArrowIcon from "@/components/ArrowIcon";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { applyOrder } from "@/lib/layout-order";
import type { MediaSlot } from "@/lib/media";
import { serviceCards, type ServiceText } from "@/lib/service-text";

/** `order`: the saved order of the cards (scope services.cards); without it they keep the order in code. */
export default function ServiceCollection({ locale, cms, detailed = false, order, hidden, slots }: { locale: Locale; cms: ServiceText & Pick<SiteText, "servicesServiceLink">; detailed?: boolean; order?: string[]; hidden?: string[]; slots?: readonly MediaSlot[] }) {
  return <div className={`journey-services${detailed ? " journey-services--detailed" : ""}`} data-ajet-list={detailed ? "services.cards" : undefined}>
    {applyOrder(serviceCards(locale, cms, slots), order, (service) => service.id, hidden).map((service, index) => <article id={detailed ? service.id : undefined} className="journey-service" key={service.id} data-ajet-item={detailed ? service.id : undefined}>
      <div className="journey-service__image"><img src={service.image} alt={service.alt} data-slot={service.slot} style={{ objectPosition: service.position }} width="1600" height="1066" loading="lazy" /></div>
      <div className="journey-service__body">{detailed && <span className="journey-service__number" aria-hidden="true">0{index + 1}</span>}<h3>{service.name}</h3><p>{service.body}</p><Link className="link-arrow" href={`/${locale}/services/${service.id}`}>{cms.servicesServiceLink}<ArrowIcon /></Link></div>
    </article>)}
  </div>;
}
