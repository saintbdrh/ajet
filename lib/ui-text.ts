// Short interface words for buttons, menus and status feedback (the motion pass, December 2026). Part of the i18n dictionary
// (lib/i18n.ts reads it as t(locale).ui); kept in its own small module so client components can import it without the whole dictionary.
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";
export const uiText = withZh({
  mn: {
    openMenu: "Цэс нээх", closeMenu: "Цэс хаах", menu: "Цэс", language: "Хэл",
    sending: "Илгээж байна…", sent: "Илгээгдлээ", copied: "Хууллаа",
    slideToApprove: "Зөвшөөрөхийн тулд баруун тийш гулсуулна уу", approveOffer: "Үнийн саналыг зөвшөөрөх",
    contact: "Холбоо барих", closeContact: "Холбоо барих цэсийг хаах", call: "Залгах", messenger: "Messenger", requestQuote: "Үнийн санал авах",
  },
  en: {
    openMenu: "Open menu", closeMenu: "Close menu", menu: "Menu", language: "Language",
    sending: "Sending…", sent: "Sent", copied: "Copied",
    slideToApprove: "Slide right to approve", approveOffer: "Approve offer",
    contact: "Contact", closeContact: "Close contact menu", call: "Call", messenger: "Messenger", requestQuote: "Request a quote",
  },
} as const);

export type UiText = { [K in keyof (typeof uiText)["mn"]]: string };

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("buttons", uiText);
