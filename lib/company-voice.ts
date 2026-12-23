import type { TextLocale } from "@/lib/i18n";

// Some saved service and blog texts open with the company's name ("A-JET Aviation flies..."). The home page cards tell them in the
// company's own voice instead ("We fly..."). Only these openings change; the saved text stays as it is.
// No \b after a Mongolian word: in JavaScript it only knows Latin letters, so it would never match there.
const openings: Record<TextLocale, [RegExp, string][]> = {
  mn: [
    [/^A-JET Aviation нь(?=\s)/i, "Манай компани"],
    [/^A-JET-ийн нислэг бүрийг(?=\s)/i, "Нислэг бүрийг"],
    [/^A-JET нь(?=\s)/i, "Бид"],
  ],
  en: [
    [/^A-JET Aviation flies\b/i, "We fly"],
    [/^A-JET Aviation arranges\b/i, "We arrange"],
    [/, and collects them\b/i, ", and collect them"],
    [/^Every A-JET flight is flown\b/i, "We fly every trip"],
    [/^A-JET flies medical flights\b/i, "We coordinate medical flights"],
  ],
};

export function companyVoice(text: string, locale: TextLocale): string {
  return openings[locale].reduce((result, [opening, replacement]) => result.replace(opening, replacement), text);
}
