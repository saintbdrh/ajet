import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
import { serviceCards, type ServiceText } from "@/lib/service-text";

export default function ServiceCollection({ locale, cms, detailed = false }: { locale: Locale; cms: ServiceText & Pick<SiteText, "servicesServiceLink">; detailed?: boolean }) {
  return <div className={`journey-services${detailed ? " journey-services--detailed" : ""}`}>
    {serviceCards(locale, cms).map((service) => <article id={detailed ? service.id : undefined} className="journey-service" key={service.id}>
      <div className="journey-service__image"><img src={service.image} alt={service.alt} width="1600" height="1066" loading="lazy" />{service.id === "photography" && <span>{locale === "mn" ? "A-JET студийн дүрслэл" : "A-JET studio visualisation"}</span>}</div>
      <div className="journey-service__body"><h3>{service.name}</h3><p>{service.body}</p>{detailed && <p>{service.detail}</p>}<Link className="link-arrow" href={`/${locale}/services/${service.id}`}>{cms.servicesServiceLink}</Link></div>
    </article>)}
  </div>;
}
