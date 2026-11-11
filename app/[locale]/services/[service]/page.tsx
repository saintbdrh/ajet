import JsonLd from "@/components/JsonLd";
import { serviceJsonLd, withSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { journeyCopy } from "@/lib/journey";
import JourneyProcess from "@/components/JourneyProcess";
export function generateStaticParams(){return ['charter','catering','photography','transfers'].map(service=>({service}));}
const get = (locale:'mn'|'en',service:string) => journeyCopy[locale].services.find(x=>x.id===service);
async function baseMetadata({params}:{params:Promise<{locale:string;service:string}>}):Promise<Metadata>{const {locale,service}=await params;if(!isLocale(locale))return {}; const s=get(locale,service);return {title:s?.name??(locale==='mn'?'Угтах, үдэх тээвэр':'Ground transfers'),description:s?.body};}
export default async function Service({params}:{params:Promise<{locale:string;service:string}>}) {
 const {locale,service}=await params;if(!isLocale(locale))notFound();const mn=locale==='mn',d=journeyCopy[locale],entry=get(locale,service);if(!entry&&service!=='transfers')notFound();
 const name=entry?.name??d.transfers,body=entry?.body??d.transferBody,detail=entry?.detail??d.transferStatus;
 const preparation:Record<string,string[]> = mn?{charter:['Чиглэл, огноо болон буцах нислэг','Зорчигчдын тоо, ачааны хэмжээ','Цаашдын тээвэр, кейтерингийн хүсэлт'],catering:['Үйлчилгээний байршил, цаг','Зочдын тоо, хүссэн үйлчилгээний хэлбэр','Цэс, хоолны сонголтыг багтай ярилцах'],photography:['Зураг авалтын санаа, зориулалт','Байршил, хүссэн огноо','Баг, тоног төхөөрөмж, хүлээлгэн өгөх материал'],transfers:['Угтах болон хүргэх байршил','Нислэгийн хуваарь, зочдын тоо','Ачаа болон цаашдын аяллын мэдээлэл']}:{charter:['Departure, destination and return plans','Party size and luggage requirements','Onward transfers and catering preferences'],catering:['Service location and preferred time','Guest count and style of service','Menu preferences to discuss with the team'],photography:['Creative brief and intended use','Locations and preferred dates','Crew, equipment and desired deliverables'],transfers:['Pickup and drop-off locations','Flight schedule and guest count','Luggage and onward itinerary']};
 return <><JsonLd data={serviceJsonLd(locale,name,body)}/><header className="signature-service-hero"><img src={entry?.image??'/img/brand/window-view.webp'} alt={entry?.alt??''} width="1600" height="1066"/><div className="wrap"><Link className="link-arrow link-arrow--back" href={`/${locale}/services`}>← {mn?'Бүх үйлчилгээ':'All services'}</Link><h1>{name}</h1><p>{body}</p><Link className="btn" href={`/${locale}/quote?service=${service==='transfers'?'charter&extras=transfers':service}`}>{d.request} ↗</Link></div></header><section className="section signature-intro"><div className="wrap signature-split"><div><p className="eyebrow">{mn?'Таны хүсэлд нийцүүлэн':'SHAPED AROUND YOU'}</p><h2>{mn?'Дэлгэрэнгүйг\nхамт төлөвлөе.':'The details make\nthe difference.'}</h2><p className="lede">{detail}</p></div><div className="signature-preparation"><h3>{mn?'Төлөвлөхөд хэрэгтэй мэдээлэл':'What helps us plan'}</h3><ul>{preparation[service].map(x=><li key={x}>{x}</li>)}</ul><p>{service==='photography'?(mn?'Гэрэл зураг, видео үйлчилгээнд нислэг автоматаар багтахгүй. Агаарын зураг авалт бол нислэг болон шаардлагатай зөвшөөрлийг тусад нь тохиролцоно.':'Photography does not automatically include a flight. Aerial work requires separate flight and permission arrangements.'):d.requestsBody}</p></div></div></section><JourneyProcess locale={locale}/></>;
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale, service } = await props.params;
  return withSeo(locale, `/services/${service}`, await baseMetadata(props));
}
