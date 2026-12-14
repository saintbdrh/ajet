import { pageText } from "@/lib/text/page-text";
export function requestFeedback(code: string | undefined, reference: string | undefined, locale: "mn" | "en") {
  const mn = locale === "mn";
  if (reference && ["notification_failed", "notification_not_configured"].includes(code ?? "")) {
    return mn
      ? `Таны хүсэлт ${reference} дугаартай хадгалагдсан боловч багт мэдэгдэл хүрсэнгүй. Дугаараа хадгалаад дахин илгээх товчийг дарж мэдэгдлийг давтан оролдоно уу.`
      : `Your request was saved as ${reference}, but the team notification was not delivered. Keep this reference and retry to resend the notification.`;
  }
  if (code === "rate_limited") return pageText[mn ? "mn" : "en"].requestFeedback.tooManyAttemptsPlease;
  if (code === "captcha") return pageText[mn ? "mn" : "en"].requestFeedback.pleaseCompleteTheVerification;
  if (["persistence_unavailable", "protection_not_configured", "persistence_failed"].includes(code ?? "")) return pageText[mn ? "mn" : "en"].requestFeedback.enquiriesAreTemporarilyUnavailable;
  return pageText[mn ? "mn" : "en"].requestFeedback.weCouldNotConfirm;
}
