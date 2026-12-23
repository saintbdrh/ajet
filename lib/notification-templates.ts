// What each staff alert says. Dependency-free: used by the notification code, the admin Text screen
// (lib/cms-fields.ts registers the SMS texts so they can be edited there) and tests.
//
// SMS texts are short on purpose. Mongolian Cyrillic is sent as UCS-2: 70 characters per SMS, so a
// longer text is billed as two or three messages. tests/notifications.test.mjs prints the segment
// count of every template with realistic values.
// Imported through the "@/" alias, which every test loader and the app resolve (lib/cms-fields.ts reaches this file).
import { fillTemplate, fitSms } from "@/lib/sms-text";

export const staffEvents = [
  "request_received", "client_approved", "client_declined", "flight_confirmed",
  // Not about a flight request: a Merch order request and the two kinds of Work With Us enquiry (admin Orders & enquiries).
  // Investor enquiries are confidential, so they are their own event: only people an owner ticks it for are told.
  "shop_order_received", "partner_inquiry_received", "investor_inquiry_received",
] as const;
/** Events about a flight request: their id is a quotes.id, so the outbox row links to the request. */
export const quoteEvents: readonly StaffEvent[] = ["request_received", "client_approved", "client_declined", "flight_confirmed"];
export type StaffEvent = (typeof staffEvents)[number];
export type AlertLocale = "mn" | "en";

/** Facts about the request an alert is about. Templates pick what they need. */
export type AlertData = {
  quoteId: string;
  name?: string; phone?: string; email?: string; organization?: string;
  service?: string; route?: string; date?: string; returnDate?: string; time?: string; passengers?: number;
  notes?: string; requestLocale?: string; revision?: number; aircraft?: string; actor?: string;
};

/** Text screen key of each SMS template (group "staffAlerts" in lib/cms-fields.ts). */
export const smsTemplateKeys = {
  request_received: "smsRequestReceived",
  client_approved: "smsClientApproved",
  client_declined: "smsClientDeclined",
  flight_confirmed: "smsFlightConfirmed",
  shop_order_received: "smsShopOrder",
  partner_inquiry_received: "smsPartnerInquiry",
  investor_inquiry_received: "smsInvestorInquiry",
} as const satisfies Record<StaffEvent, string>;
export type SmsTemplateKey = (typeof smsTemplateKeys)[StaffEvent];

/** Built-in SMS texts. Placeholders: {id} {name} {phone} {date} {route} {revision} {aircraft}. */
export const smsTemplateDefaults: Record<SmsTemplateKey, Record<AlertLocale, string>> = {
  smsRequestReceived: { mn: "A-JET: Шинэ хүсэлт {id}. {name} {phone}, {date}.", en: "A-JET: New request {id}. {name} {phone}, {date}." },
  smsClientApproved: { mn: "A-JET: {id} үнийн саналыг зөвшөөрлөө.", en: "A-JET: Client approved quote {id}." },
  smsClientDeclined: { mn: "A-JET: {id} үнийн саналаас татгалзлаа.", en: "A-JET: Client declined quote {id}." },
  smsFlightConfirmed: { mn: "A-JET: {id} баталгаажлаа. {date}.", en: "A-JET: {id} confirmed for {date}." },
  smsShopOrder: { mn: "A-JET: Мерчийн захиалга {id}. {name} {phone}.", en: "A-JET: Merch order {id}. {name} {phone}." },
  smsPartnerInquiry: { mn: "A-JET: Хамтран ажиллах санал {id}. {name} {phone}.", en: "A-JET: Partnership enquiry {id}. {name} {phone}." },
  // Only the reference, no name or number: an investor enquiry is confidential, and a text message can be read over a shoulder.
  smsInvestorInquiry: { mn: "A-JET: Хөрөнгө оруулалтын санал {id}. Админд үзнэ үү.", en: "A-JET: Investor enquiry {id}. See the admin." },
};

export type SmsTemplates = Record<SmsTemplateKey, Record<AlertLocale, string>>;

/** The SMS for one event and language, cut to at most two segments. Long names are shortened first. */
export function staffSms(event: StaffEvent, locale: AlertLocale, data: AlertData, templates: SmsTemplates = smsTemplateDefaults): string {
  const template = templates[smsTemplateKeys[event]]?.[locale]?.trim() || smsTemplateDefaults[smsTemplateKeys[event]][locale];
  const name = (data.name ?? "").trim();
  return fitSms(fillTemplate(template, {
    id: data.quoteId,
    name: name.length > 20 ? `${name.slice(0, 19)}…` : name,
    phone: data.phone, date: data.date, route: data.route, revision: data.revision, aircraft: data.aircraft,
  }));
}

const emailCopy = {
  en: {
    subject: { request_received: "Service request {id}", client_approved: "Client approved quote {id}", client_declined: "Client declined quote {id}", flight_confirmed: "Booking {id} confirmed", shop_order_received: "Merch order {id}", partner_inquiry_received: "Partnership enquiry {id}", investor_inquiry_received: "Investor enquiry {id}" },
    lead: { request_received: "Service request {id}", client_approved: "Client approved quote {id}, revision {revision}.", client_declined: "Client declined quote {id}, revision {revision}.", flight_confirmed: "{service} {id} confirmed by {actor}.", shop_order_received: "Merch order request {id}. Nothing is paid on the site: call or email the customer. Admin: Orders & enquiries.", partner_inquiry_received: "Partnership enquiry {id}. Admin: Orders & enquiries.", investor_inquiry_received: "Investor enquiry {id} (confidential). Admin: Orders & enquiries." },
    labels: { name: "Name", phone: "Phone", email: "Email", organization: "Organization", service: "Service", route: "Route / location", date: "Date", returnDate: "Return date", passengers: "Passengers / guests", notes: "Notes", requestLocale: "Language", aircraft: "Aircraft" },
  },
  mn: {
    subject: { request_received: "Үйлчилгээний хүсэлт {id}", client_approved: "Үйлчлүүлэгч {id} үнийн саналыг зөвшөөрлөө", client_declined: "Үйлчлүүлэгч {id} үнийн саналаас татгалзлаа", flight_confirmed: "{id} захиалга баталгаажлаа", shop_order_received: "Merch захиалга {id}", partner_inquiry_received: "Хамтран ажиллах санал {id}", investor_inquiry_received: "Хөрөнгө оруулалтын санал {id}" },
    lead: { request_received: "Үйлчилгээний хүсэлт {id}", client_approved: "Үйлчлүүлэгч {id} үнийн саналын {revision}-р хувилбарыг зөвшөөрлөө.", client_declined: "Үйлчлүүлэгч {id} үнийн саналын {revision}-р хувилбараас татгалзлаа.", flight_confirmed: "{service} {id}-г {actor} баталгаажууллаа.", shop_order_received: "Merch захиалгын хүсэлт {id}. Сайт дээр төлбөр авдаггүй: үйлчлүүлэгчтэй утсаар эсвэл имэйлээр холбогдоно уу. Админ: Захиалга, санал.", partner_inquiry_received: "Хамтран ажиллах санал {id}. Админ: Захиалга, санал.", investor_inquiry_received: "Хөрөнгө оруулалтын санал {id} (нууцлалтай). Админ: Захиалга, санал." },
    labels: { name: "Нэр", phone: "Утас", email: "И-мэйл", organization: "Байгууллага", service: "Үйлчилгээ", route: "Чиглэл / байршил", date: "Огноо", returnDate: "Буцах өдөр", passengers: "Зорчигч / зочин", notes: "Тэмдэглэл", requestLocale: "Хэл", aircraft: "Нисдэг тэрэг" },
  },
} as const;

/** The email (and Telegram) version of an alert: one lead line, then every known fact on its own line. */
export function staffEmail(event: StaffEvent, locale: AlertLocale, data: AlertData): { subject: string; body: string } {
  const copy = emailCopy[locale];
  const values = { id: data.quoteId, revision: data.revision, service: data.service ?? "", actor: data.actor ?? "" };
  const facts: Array<[keyof typeof copy.labels, string | number | undefined]> = [
    ["name", data.name], ["phone", data.phone], ["email", data.email], ["organization", data.organization],
    ["service", event === "flight_confirmed" ? undefined : data.service], ["route", data.route],
    ["date", [data.date, data.time].filter(Boolean).join(" ") || undefined], ["returnDate", data.returnDate], ["passengers", data.passengers],
    ["aircraft", data.aircraft], ["notes", data.notes], ["requestLocale", data.requestLocale],
  ];
  const lines = facts.filter(([, value]) => value !== undefined && value !== "").map(([key, value]) => `${copy.labels[key]}: ${value}`);
  return {
    subject: fillTemplate(copy.subject[event], values),
    body: [fillTemplate(copy.lead[event], values), ...lines].join("\n"),
  };
}
