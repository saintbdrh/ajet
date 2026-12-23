"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n";

const label: Record<Locale, string> = { mn: "МН", en: "EN", zh: "中文" };
const tag: Record<Locale, string> = { mn: "mn", en: "en", zh: "zh-Hans" };

/** The other languages of the same page: on a Mongolian page EN and 中文, and so on (Chinese added 23 December 2026). */
export default function LangSwitch({ locale }: { locale: Locale }) {
  const path = usePathname() ?? `/${locale}`;
  const router = useRouter();
  return (
    <span className="lang-switch">
      {locales.filter((other) => other !== locale).map((other) => {
        const href = path.replace(/^\/(mn|en|zh)(?=\/|$)/, `/${other}`);
        return (
          <Link key={other} href={href} onClick={(event) => {
            if (window.location.search || window.location.hash) {
              event.preventDefault();
              router.push(`${href}${window.location.search}${window.location.hash}`);
            }
          }} hrefLang={tag[other]} lang={tag[other]} className="lang">
            {label[other]}
          </Link>
        );
      })}
    </span>
  );
}
