// Email templates staff use from the admin (browser-safe, no database imports). Built-in wording in both languages; owners can
// change it on the admin Email templates screen (table `email_templates`), and a saved version wins over the built-in one.
// The built-in wording makes no promises about prices, times or availability: staff add those when they write to the person.
import type { Locale } from "@/lib/i18n";

export type MailKind = "quote" | "customer" | "application";
export type Localized = Record<Locale, string>;
export type MailTemplate = { key: string; kind: MailKind; label: Localized; subject: Localized; body: Localized };
export type MailVars = { name?: string; reference?: string; route?: string; date?: string; staff?: string };

export const mailPlaceholders = ["name", "reference", "route", "date", "staff"] as const;
export const placeholderHelp: Record<(typeof mailPlaceholders)[number], Localized> = {
  name: { mn: "Хүлээн авагчийн нэр", en: "The person's name" },
  reference: { mn: "Хүсэлтийн дугаар", en: "Request number" },
  route: { mn: "Чиглэл", en: "Route" },
  date: { mn: "Огноо", en: "Date" },
  staff: { mn: "Таны нэр", en: "Your name" },
};

const signature = { mn: "Хүндэтгэсэн,\n{staff}\nAJet", en: "Kind regards,\n{staff}\nAJet" };
const withSignature = (mn: string, en: string): Localized => ({ mn: `${mn}\n\n${signature.mn}`, en: `${en}\n\n${signature.en}` });

export const mailTemplates: MailTemplate[] = [
  {
    key: "quote_received", kind: "quote",
    label: { mn: "Хүсэлтийг хүлээн авсан", en: "Request received" },
    subject: { mn: "Таны хүсэлтийг хүлээн авлаа {reference}", en: "We received your request {reference}" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nТаны {route} чиглэлийн нислэгийн хүсэлтийг ({reference}) хүлээн авлаа. Бид хүсэлтийг хянаад тантай эргэн холбогдоно.",
      "Hello {name},\n\nWe received your flight request for {route} ({reference}). We will review it and get back to you.",
    ),
  },
  {
    key: "quote_need_details", kind: "quote",
    label: { mn: "Нэмэлт мэдээлэл хэрэгтэй", en: "Need more details" },
    subject: { mn: "Хүсэлт {reference}: нэмэлт мэдээлэл хэрэгтэй байна", en: "Request {reference}: we need a few more details" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nТаны хүсэлтийг ({reference}) бэлтгэхийн тулд дараах мэдээлэл хэрэгтэй байна:\n- \n\nЭнэ имэйлд хариу бичвэл бид үргэлжлүүлнэ.",
      "Hello {name},\n\nTo prepare your request ({reference}) we need the following:\n- \n\nPlease reply to this email and we will carry on.",
    ),
  },
  {
    key: "quote_followup", kind: "quote",
    label: { mn: "Саналын дараах лавлагаа", en: "Follow up on an offer" },
    subject: { mn: "Хүсэлт {reference}: санал дээр асуух зүйл байна уу?", en: "Request {reference}: any questions about the offer?" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nТанд илгээсэн саналын талаар асуух зүйл байвал бидэнд мэдэгдээрэй. Саналыг имэйлээр ирсэн холбоосоор шийдэж болно.",
      "Hello {name},\n\nIf you have any questions about the offer we sent you, please let us know. You can decide on the offer using the link in the email we sent.",
    ),
  },
  {
    key: "quote_declined", kind: "quote",
    label: { mn: "Энэ удаа нисэх боломжгүй", en: "We cannot fly this time" },
    subject: { mn: "Хүсэлт {reference}: энэ удаа нисэх боломжгүй байна", en: "Request {reference}: we cannot fly this time" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nХүсэлтийг ({reference}) судалсан боловч харамсалтай нь энэ удаа таны хүссэн нислэгийг гүйцэтгэх боломжгүй боллоо. Ойлгосонд баярлалаа. Дахин хүсэлт илгээхийг таатай хүлээн авна.",
      "Hello {name},\n\nWe looked at your request ({reference}) but unfortunately we cannot operate the flight you asked for this time. Thank you for understanding, and you are welcome to send us another request.",
    ),
  },
  {
    key: "quote_thanks", kind: "quote",
    label: { mn: "Нислэгийн дараах талархал", en: "Thank you after the flight" },
    subject: { mn: "Манайхаар нисэхээр сонгосонд баярлалаа", en: "Thank you for flying with us" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nAJet-ийг сонгосонд баярлалаа. Нислэг таалагдсан гэж найдаж байна. Санал, сэтгэгдлээ хуваалцвал бидэнд маш их тус болно.",
      "Hello {name},\n\nThank you for choosing AJet. We hope you enjoyed the flight. Any feedback you share helps us a lot.",
    ),
  },
  {
    key: "customer_thanks", kind: "customer",
    label: { mn: "Талархал", en: "Thank you" },
    subject: { mn: "AJet-ийг сонгосонд баярлалаа", en: "Thank you for choosing AJet" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nAJet-тэй хамт нисдэг тэргээр аялсанд баярлалаа. Дахин тантай уулзахыг тэсэн ядан хүлээж байна.",
      "Hello {name},\n\nThank you for travelling with AJet. We look forward to flying with you again.",
    ),
  },
  {
    key: "customer_message", kind: "customer",
    label: { mn: "Өөрийн мессеж", en: "Your own message" },
    subject: { mn: "AJet-ээс", en: "From AJet" },
    body: withSignature("Сайн байна уу, {name}.\n\n", "Hello {name},\n\n"),
  },
  {
    key: "application_interview", kind: "application",
    label: { mn: "Ярилцлагад урих", en: "Invite to an interview" },
    subject: { mn: "AJet: ярилцлагад урих", en: "AJet: invitation to an interview" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nАжлын хүсэлт илгээсэнд баярлалаа. Таныг ярилцлагад урихад таатай байна.\n\nОгноо, цаг: {date}\nГазар: \n\nТохирохгүй бол энэ имэйлд хариу бичиж өөр цаг санал болгоно уу.",
      "Hello {name},\n\nThank you for applying. We would like to invite you to an interview.\n\nDate and time: {date}\nPlace: \n\nIf this does not suit you, please reply to this email and suggest another time.",
    ),
  },
  {
    key: "application_received", kind: "application",
    label: { mn: "Анкетыг хүлээн авсан", en: "Application received" },
    subject: { mn: "AJet: таны анкетыг хүлээн авлаа", en: "AJet: we received your application" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nТаны ажлын хүсэлтийг хүлээн авлаа. Бид танилцаад шаардлагатай бол тантай холбогдоно.",
      "Hello {name},\n\nWe received your job application. We will go through it and contact you if needed.",
    ),
  },
  {
    key: "application_not_selected", kind: "application",
    label: { mn: "Энэ удаа сонгогдоогүй", en: "Not selected this time" },
    subject: { mn: "AJet: ажлын хүсэлтийн хариу", en: "AJet: reply to your application" },
    body: withSignature(
      "Сайн байна уу, {name}.\n\nАжлын хүсэлт илгээсэнд баярлалаа. Харамсалтай нь энэ удаа бид өөр хүнийг сонгосон. Танд амжилт хүсье, нээлттэй ажлын байр гарвал дахин хүсэлт илгээнэ үү.",
      "Hello {name},\n\nThank you for applying. Unfortunately we have chosen another candidate this time. We wish you well, and you are welcome to apply again when there is an open position.",
    ),
  },
];

export const mailTemplateKeys = mailTemplates.map((template) => template.key);
export const templatesFor = (kind: MailKind) => mailTemplates.filter((template) => template.kind === kind);
export const findTemplate = (key: string) => mailTemplates.find((template) => template.key === key);

/** Fills {placeholders}; one with no value becomes empty, and an unknown {word} is left as typed. */
export function renderTemplate(text: string, vars: MailVars): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? (vars as Record<string, string | undefined>)[key] ?? "" : whole));
}

/** Placeholders written in a text that the system does not know (for example a typo like {nmae}). */
export function unknownPlaceholders(text: string): string[] {
  const known = new Set<string>(mailPlaceholders);
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).filter((key) => !known.has(key)))];
}

/** The text a template shows for a language: the saved version when there is one, else the built-in one. */
export function resolveTemplate(template: MailTemplate, locale: Locale, saved?: { subject: string; body: string } | null) {
  return { subject: saved?.subject ?? template.subject[locale], body: saved?.body ?? template.body[locale], custom: Boolean(saved) };
}
