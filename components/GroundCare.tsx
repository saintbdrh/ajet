import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";

export default function GroundCare({ locale, cms }: { locale: Locale; cms: Pick<SiteText, "transfersKicker" | "transfersTitle" | "transfersStatus" | "transfersBody" | "transfersAction"> }) {
  return <section className="section ground-care"><div className="wrap ground-care__grid"><div><p className="eyebrow">{cms.transfersKicker}</p><h2>{cms.transfersTitle}</h2></div><div><span className="ground-care__status">{cms.transfersStatus}</span><p className="lede">{cms.transfersBody}</p><Link href={`/${locale}/quote?extras=transfers`} className="link-arrow">{cms.transfersAction}</Link></div></div></section>;
}
