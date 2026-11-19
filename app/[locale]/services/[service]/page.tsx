import JsonLd from "@/components/JsonLd";
import { serviceJsonLd, withSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { isServiceId } from "@/lib/journey";
import JourneyProcess from "@/components/JourneyProcess";
import type { SiteText } from "@/lib/cms-fields";
import { getMediaSlots, getSiteText } from "@/lib/content";
import SlotImage from "@/components/SlotImage";
import { serviceCards } from "@/lib/service-text";
export function generateStaticParams(){return ['charter','catering','photography','transfers'].map(service=>({service}));}
const get = (locale:'mn'|'en',service:string,cms:SiteText) => isServiceId(service) ? serviceCards(locale,cms).find(x=>x.id===service) : undefined;
async function baseMetadata({params}:{params:Promise<{locale:string;service:string}>}):Promise<Metadata>{const {locale,service}=await params;if(!isLocale(locale))return {}; const cms=await getSiteText(locale); const s=get(locale,service,cms);return {title:s?.name??cms.transfersMetaTitle,description:s?.body};}
export default async function Service({params}:{params:Promise<{locale:string;service:string}>}) {
 const {locale,service}=await params;if(!isLocale(locale))notFound();const [cms,slots]=await Promise.all([getSiteText(locale),getMediaSlots()]),entry=get(locale,service,cms);if(!entry&&service!=='transfers')notFound();
 const name=entry?.name??cms.transfersName,body=entry?.body??cms.transfersBody,detail=entry?.detail??cms.transfersStatus;
 const preparation:Record<string,string[]> = {charter:[cms.servicePrepCharter1,cms.servicePrepCharter2,cms.servicePrepCharter3],catering:[cms.servicePrepCatering1,cms.servicePrepCatering2,cms.servicePrepCatering3],photography:[cms.servicePrepPhotography1,cms.servicePrepPhotography2,cms.servicePrepPhotography3],transfers:[cms.servicePrepTransfers1,cms.servicePrepTransfers2,cms.servicePrepTransfers3]};
 return <><JsonLd data={serviceJsonLd(locale,name,body)}/><header className="signature-service-hero"><SlotImage slots={slots} slot={`service-${service}`} locale={locale} width="1600" height="1066"/><div className="wrap"><Link className="link-arrow link-arrow--back" href={`/${locale}/services`}>← {cms.serviceBackLink}</Link><h1>{name}</h1><p>{body}</p><Link className="btn" href={`/${locale}/quote?service=${service==='transfers'?'charter&extras=transfers':service}`}>{cms.serviceRequestButton}</Link></div></header><section className="section signature-intro"><div className="wrap signature-split"><div><p className="eyebrow">{cms.serviceDetailKicker}</p><h2>{cms.serviceDetailTitle}</h2><p className="lede">{detail}</p></div><div className="signature-preparation"><h3>{cms.servicePlanTitle}</h3><ul>{preparation[service].map(x=><li key={x}>{x}</li>)}</ul><p>{service==='photography'?cms.servicePhotographyNote:cms.requestsBody}</p></div></div></section><JourneyProcess locale={locale} cms={cms}/></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale, service } = await props.params;
  return withSeo(locale, `/services/${service}`, await baseMetadata(props));
}
