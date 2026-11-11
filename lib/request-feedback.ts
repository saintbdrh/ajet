export function requestFeedback(code: string | undefined, reference: string | undefined, locale: "mn" | "en") {
  const mn = locale === "mn";
  if (reference && ["notification_failed", "notification_not_configured"].includes(code ?? "")) {
    return mn
      ? `Таны хүсэлт ${reference} дугаартай хадгалагдсан боловч багт мэдэгдэл хүрсэнгүй. Дугаараа хадгалаад дахин илгээх товчийг дарж мэдэгдлийг давтан оролдоно уу.`
      : `Your request was saved as ${reference}, but the team notification was not delivered. Keep this reference and retry to resend the notification.`;
  }
  if (code === "rate_limited") return mn ? "Хэт олон оролдлого хийсэн байна. Түр хүлээгээд дахин оролдоно уу. Мэдээлэл тань хэвээр байна." : "Too many attempts. Please wait before retrying. Your details are still here.";
  if (code === "captcha") return mn ? "Баталгаажуулалтыг дахин хийгээд хүсэлтээ илгээнэ үү." : "Please complete the verification again and retry.";
  if (["persistence_unavailable", "protection_not_configured", "persistence_failed"].includes(code ?? "")) return mn ? "Хүсэлтийг одоогоор хүлээн авах боломжгүй байна. Мэдээлэл тань энэ хуудсанд хэвээр байгаа тул дараа дахин оролдоно уу." : "Enquiries are temporarily unavailable. Your details remain on this page; please retry later.";
  return mn ? "Хүсэлт амжилттай илгээгдсэн эсэхийг баталгаажуулж чадсангүй. Мэдээллээ хэвээр үлдээгээд дахин оролдоно уу." : "We could not confirm receipt. Keep your details unchanged and retry.";
}
