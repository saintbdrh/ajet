// Wording of the Work With Us section and its partner / investor forms. The job seekers pathway keeps the careers wording
// (lib/experiences.ts and the Text screen); nothing here promises a reply time, a deal, or any investment terms.

import type { Locale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";

export const workText = {
  mn: {
    kicker: "Хамтрах", title: "Бидэнтэй ажиллах", intro: "Ажил горилогч, түнш байгууллага, хөрөнгө оруулагч бүхэнд зориулсан нэг цэг.",
    seekers: "Ажил горилогчдод", seekersIntro: "Нээлттэй ажлын байрыг үзэж, анкетаа илгээнэ үү.",
    partners: "Түнш байгууллагад", partnersIntro: "Хамтын ажиллагааны санал, байгууллагынхаа мэдээллийг илгээнэ үү.",
    investors: "Хөрөнгө оруулагчдад", investorsIntro: "Хөрөнгө оруулалтын сонирхлоо илгээнэ үү. Мэдээллийг нууцлан үзнэ.",
    // The fuller description beside each form on /work, and the business forms' headings (22 December 2026).
    seekersBody: "A-JET-ийн баг нисгэгч, инженер, засвар үйлчилгээний техникч, нислэгийн үйл ажиллагаа болон зорчигчийн үйлчилгээний ажилтнуудаас бүрддэг. Аюулгүй ажиллагааг эрхэмлэдэг, мэргэжлээ хөгжүүлэх хүсэлтэй хүмүүстэй хамтран ажиллахыг бид хүсэж байна.",
    partnersHeading: "Хамтын ажиллагаа",
    partnersBody: "Аялал жуулчлалын компани, зочид буудал, амралтын газар, эмнэлэг, арга хэмжээ зохион байгуулагч зэрэг байгууллагуудтай хамтран ажиллахад бид нээлттэй. Манай баг санал бүрийг хянаж, тантай холбогдоно.",
    investorsHeading: "Хөрөнгө оруулалт",
    investorsBody: "A-JET Монголд нисдэг тэрэгний захиалгат нислэг, эмнэлгийн тээвэр, аялал жуулчлалын үйлчилгээг хөгжүүлж байна. Бидэнтэй хамт өсөх сонирхолтой хөрөнгө оруулагчидтай танилцахад таатай байна.",
    investorNote: "Энэ нь анхны танилцуулга. Нөхцөл, дүнг энд зарлаагүй бөгөөд бид тантай шууд холбогдоно.",
    name: "Овог нэр", organization: "Байгууллага", email: "И-мэйл", phone: "Утас (заавал биш)",
    interestPartner: "Хамтын ажиллагааны чиглэл", interestInvestor: "Сонирхол (заавал биш)",
    message: "Санал, тайлбар", consent: "Миний илгээсэн мэдээллээр надтай холбогдохыг зөвшөөрч байна.",
    send: "Санал илгээх", sending: "Илгээж байна...", okTitle: "Таны саналыг хүлээн авлаа", reference: "Дугаар",
    okBody: "Манай баг саналыг хянаад таны өгсөн и-мэйл эсвэл утсаар холбогдоно.",
    error: "Илгээж чадсангүй. Дахин оролдох эсвэл утсаар холбогдоно уу.",
    openSeekers: "Ажлын байр үзэх", openPartners: "Санал илгээх", openInvestors: "Холбогдох", close: "Хаах",
  },
  en: {
    kicker: "Work with us", title: "Work With Us", intro: "One place for job seekers, partner organisations and investors.",
    seekers: "For Job Seekers", seekersIntro: "See the open positions and send your details.",
    partners: "For Partners", partnersIntro: "Tell us about your organisation and how we could work together.",
    investors: "For Investors", investorsIntro: "Tell us about your interest. Your enquiry is handled in confidence.",
    seekersBody: "The A-JET team brings together pilots, engineers and maintenance technicians, flight operations and passenger service staff. We look for people who put safety first and want to grow in their profession.",
    partnersHeading: "Partnerships",
    partnersBody: "We are open to working with travel companies, hotels and resorts, hospitals, event organisers and other organisations. Our team reviews every proposal and will get back to you.",
    investorsHeading: "Investment",
    investorsBody: "A-JET is building helicopter charter, medical transport and travel services in Mongolia. We welcome a conversation with investors who would like to grow with us.",
    investorNote: "This is a first introduction. No terms or figures are published here; we will contact you directly.",
    name: "Full name", organization: "Organisation", email: "Email", phone: "Phone (optional)",
    interestPartner: "Area of collaboration", interestInvestor: "Interest (optional)",
    message: "Your proposal or message", consent: "I agree to be contacted about the information I send.",
    send: "Send enquiry", sending: "Sending...", okTitle: "We have received your enquiry", reference: "Reference",
    okBody: "Our team will review it and reply by the email or phone you gave.",
    error: "Could not send. Please try again or contact us by phone.",
    openSeekers: "See open positions", openPartners: "Send a proposal", openInvestors: "Get in touch", close: "Close",
  },
} as const;

export type WorkText = (typeof workText)[Locale];

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("work", workText);
