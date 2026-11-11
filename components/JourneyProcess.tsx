import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
type ProcessText = Pick<SiteText, "processKicker" | "processTitle" | "processLink" | "processStep1Title" | "processStep1Body" | "processStep2Title" | "processStep2Body" | "processStep3Title" | "processStep3Body">;
export default function JourneyProcess({locale,cms}:{locale:Locale;cms:ProcessText}) {
 const steps=[[cms.processStep1Title,cms.processStep1Body],[cms.processStep2Title,cms.processStep2Body],[cms.processStep3Title,cms.processStep3Body]];
 return <section className="signature-process section"><div className="wrap"><div className="section__head"><div><p className="eyebrow">{cms.processKicker}</p><h2>{cms.processTitle}</h2></div><Link className="link-arrow" href={`/${locale}/estimate`}>{cms.processLink}</Link></div><ol>{steps.map(([title,body],i)=><li key={title}><span>0{i+1}</span><h3>{title}</h3><p>{body}</p></li>)}</ol></div></section>;
}
