import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
type ExperienceText = Pick<SiteText, "experiencesKicker" | "experiencesTitle" | "experiencesIntro" | "experience1Title" | "experience1Body" | "experience2Title" | "experience2Body" | "experience3Title" | "experience3Body">;
export default function ExperienceCollection({locale,cms}:{locale:Locale;cms:ExperienceText}) {
 const mn=locale==='mn';
 const items=[{id:'escape',image:'/img/brand/mountain-view.webp',title:cms.experience1Title,body:cms.experience1Body,href:'estimate'}, {id:'business',image:'/img/ajet/ec145-rooftop.webp',title:cms.experience2Title,body:cms.experience2Body,href:'services/charter'}, {id:'moments',image:'/img/brand/window-view.webp',title:cms.experience3Title,body:cms.experience3Body,href:'services/photography'}];
 return <section className="section signature-experiences" id="destinations"><div className="wrap"><div className="section__head"><div><p className="eyebrow">{cms.experiencesKicker}</p><h2>{cms.experiencesTitle}</h2></div><p className="lede">{cms.experiencesIntro}</p></div><div className="signature-experience-grid">{items.map(x=><Link href={`/${locale}/${x.href}`} key={x.id}><div className="signature-experience-image"><img src={x.image} alt="" loading="lazy" width="1000" height="1200"/></div><h3>{x.title}</h3><p>{x.body}</p></Link>)}</div><p className="note">{mn?'Зургууд нь аяллын уур амьсгалыг илэрхийлнэ. Маршрут, буух талбайг хүсэлт бүрээр баталгаажуулна.':'Imagery conveys the spirit of the experience. Routes and landing arrangements are confirmed individually.'}</p></div></section>;
}
