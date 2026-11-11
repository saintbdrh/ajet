import Link from "next/link";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
type GuideText = Pick<SiteText, "guideKicker" | "guideTitle" | "guideLink" | "guide1Question" | "guide1Answer" | "guide2Question" | "guide2Answer" | "guide3Question" | "guide3Answer">;
export default function PassengerGuide({locale,cms}:{locale:Locale;cms:GuideText}) {
 const items=[[cms.guide1Question,cms.guide1Answer],[cms.guide2Question,cms.guide2Answer],[cms.guide3Question,cms.guide3Answer]];
 return <section className="section passenger-guide"><div className="wrap signature-split"><div><p className="eyebrow">{cms.guideKicker}</p><h2>{cms.guideTitle}</h2><Link href={`/${locale}/safety`} className="link-arrow">{cms.guideLink}</Link></div><div className="signature-faq">{items.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">＋</span></summary><p>{a}</p></details>)}</div></div></section>;
}
