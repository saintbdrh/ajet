import { pageText } from "@/lib/text/page-text";
export function requestFeedback(code: string | undefined, reference: string | undefined, locale: "mn" | "en" | "zh") {
  const mn = locale === "mn";
  if (reference && ["notification_failed", "notification_not_configured"].includes(code ?? "")) {
    if (locale === "zh") return `您的请求已保存，编号 ${reference}，但通知未能送达我们的团队。请保存此编号，并点击重新发送。`;
    return mn
      ? `Таны хүсэлт ${reference} дугаартай хадгалагдсан боловч багт мэдэгдэл хүрсэнгүй. Дугаараа хадгалаад дахин илгээх товчийг дарж мэдэгдлийг давтан оролдоно уу.`
      : `Your request was saved as ${reference}, but the team notification was not delivered. Keep this reference and retry to resend the notification.`;
  }
  if (code === "rate_limited") return pageText[locale].requestFeedback.tooManyAttemptsPlease;
  if (code === "captcha") return pageText[locale].requestFeedback.pleaseCompleteTheVerification;
  if (["persistence_unavailable", "protection_not_configured", "persistence_failed"].includes(code ?? "")) return pageText[locale].requestFeedback.enquiriesAreTemporarilyUnavailable;
  return pageText[locale].requestFeedback.weCouldNotConfirm;
}
