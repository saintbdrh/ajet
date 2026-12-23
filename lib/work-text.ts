// Wording of the Work With Us section and its partner / investor forms. The job seekers pathway keeps the careers wording
// (lib/experiences.ts and the Text screen); nothing here promises a reply time, a deal, or any investment terms.

import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

export const workText = withZh({
  mn: {
    kicker: "Хамтрах", title: "Хамтран ажиллах", intro: "Ажил горилогч, хамтрагч байгууллага, хөрөнгө оруулагчдад.",
    seekers: "Ажил горилогчдод", seekersIntro: "Нээлттэй ажлын байртай танилцаж, анкетаа илгээнэ үү.",
    partners: "Түнш байгууллагад", partnersIntro: "Байгууллагынхаа танилцуулга, хамтран ажиллах саналаа илгээнэ үү.",
    investors: "Хөрөнгө оруулагчдад", investorsIntro: "Хөрөнгө оруулах сонирхолтой бол бидэнд мэдэгдэнэ үү. Таны хүсэлтийн нууцлалыг хадгална.",
    // The fuller description beside each form on /work, and the business forms' headings (22 December 2026).
    seekersBody: "Манай багт нисгэгч, инженер, техникч, нислэгийн үйл ажиллагаа, зорчигчийн үйлчилгээний ажилтнууд ажилладаг. Аюулгүй ажиллагааг эрхэмлэдэг, мэргэжлээрээ өсөх хүсэлтэй хүмүүсийг урьж байна.",
    partnersHeading: "Хамтын ажиллагаа",
    partnersBody: "Аяллын компани, зочид буудал, амралтын газар, эмнэлэг, арга хэмжээ зохион байгуулагч болон бусад байгууллагын саналыг хүлээн авна. Санал бүрийг нягталж, тантай холбогдоно.",
    investorsHeading: "Хөрөнгө оруулалт",
    investorsBody: "A-JET Монголд нисдэг тэрэгний захиалгат нислэг, эмнэлгийн тээвэр, аяллын үйлчилгээг хөгжүүлж байна. Хөрөнгө оруулагчидтай санал солилцоход нээлттэй.",
    investorNote: "Энэ бол анхны танилцуулга. Хөрөнгө оруулалтын нөхцөл, дүнг энд нийтлээгүй. Бид тантай шууд холбогдоно.",
    name: "Овог, нэр", organization: "Байгууллага", email: "И-мэйл", phone: "Утас (заавал биш)",
    interestPartner: "Хамтын ажиллагааны чиглэл", interestInvestor: "Сонирхол (заавал биш)",
    message: "Санал, тайлбар", consent: "Миний илгээсэн мэдээллийг ашиглан надтай холбогдохыг зөвшөөрч байна.",
    send: "Санал илгээх", sending: "Илгээж байна...", okTitle: "Таны саналыг хүлээн авлаа", reference: "Дугаар",
    okBody: "Манай баг таны саналыг нягтлаад, маягтад бичсэн цахим хаяг эсвэл утасны дугаараар тань холбогдоно.",
    error: "Илгээж чадсангүй. Дахин оролдох эсвэл утсаар холбогдоно уу.",
    openSeekers: "Ажлын байр үзэх", openPartners: "Санал илгээх", openInvestors: "Холбогдох", close: "Хаах",
  },
  en: {
    kicker: "Work with us", title: "Work With Us", intro: "For job seekers, partner organisations and investors.",
    seekers: "For Job Seekers", seekersIntro: "See the open positions and send your details.",
    partners: "For Partners", partnersIntro: "Tell us about your organisation and how we could work together.",
    investors: "For Investors", investorsIntro: "Tell us about your interest. Your enquiry is handled in confidence.",
    seekersBody: "Our team brings together pilots, engineers, technicians, flight operations and passenger service staff. We look for people who put safety first and want to grow in their profession.",
    partnersHeading: "Partnerships",
    partnersBody: "We welcome proposals from travel companies, hotels, resorts, hospitals, event organisers and other organisations. Our team reviews each one and will be in touch.",
    investorsHeading: "Investment",
    investorsBody: "A-JET is developing helicopter charter, medical transport and travel services in Mongolia. We welcome conversations with investors.",
    investorNote: "This is a first introduction. No terms or figures are published here; we will contact you directly.",
    name: "Full name", organization: "Organisation", email: "Email", phone: "Phone (optional)",
    interestPartner: "Area of collaboration", interestInvestor: "Interest (optional)",
    message: "Your proposal or message", consent: "I agree to be contacted about the information I send.",
    send: "Send enquiry", sending: "Sending...", okTitle: "We have received your enquiry", reference: "Reference",
    okBody: "Our team will review it and reply by the email or phone you gave.",
    error: "Could not send. Please try again or contact us by phone.",
    openSeekers: "See open positions", openPartners: "Send a proposal", openInvestors: "Get in touch", close: "Close",
  },
} as const);

export type WorkText = (typeof workText)[Locale];

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("work", workText);
