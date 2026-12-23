"use client";

import { useEffect, useState } from "react";
import type { TextLocale } from "@/lib/i18n";

// "How this works" under each admin screen's title: a few short steps for staff who are new to it. Closing it is remembered
// in this browser per screen; the "?" button brings it back. Only describes what the admin itself does.

type Tips = Record<string, { mn: string[]; en: string[] }>;

const tips: Tips = {
  today: {
    mn: ["Тоо бүхий карт дээр дарахад тухайн жагсаалт нээгдэнэ.", "\"Утсаар ирсэн хүсэлт\" нь утсаар ярьсан хүний хүсэлтийг бүртгэнэ.", "Дээд талын хонх шинэ хүсэлт, хариуг харуулна."],
    en: ["Click a card with a number to open that list.", "\"Request by phone\" records a request someone made by phone.", "The bell at the top shows new requests and client answers."],
  },
  quotes: {
    mn: ["Нэр дээр дарж хүсэлтийн хуудсыг нээнэ: алхмууд, түүх, дараагийн хийх зүйл.", "Үнийн санал үүсгээд \"Илгээх\" дарахад үйлчлүүлэгч и-мэйлээр зөвшөөрөх холбоос авна.", "\"Excel-д татах\" нь харагдаж буй жагсаалтыг файл болгоно."],
    en: ["Click a name to open the request: its steps, history and next action.", "Create an offer and press Send; the client gets an email link to approve it.", "\"Download for Excel\" saves the list you see as a file."],
  },
  calendar: {
    mn: ["Өнгө нь төлөвийг заана: баталгаажсан, зөвшөөрсөн, хүлээгдэж буй, дууссан.", "Нислэг дээр дарахад хүсэлтийн хуудас нээгдэнэ."],
    en: ["Colours show the state: confirmed, approved, waiting, completed.", "Click a flight to open its request."],
  },
  customers: {
    mn: ["Хүсэлт ирэхэд үйлчлүүлэгч утас эсвэл и-мэйлээр автоматаар бүртгэгдэнэ.", "Шошгоор (VIP, байгууллага…) шүүж, байгууллагын дансанд холбоно.", "\"Байгууллагууд\" хэсэгт нэг байгууллагын бүх холбоо барих хүн харагдана."],
    en: ["Customers are added automatically from requests, matched by phone or email.", "Filter by tag (VIP, corporate…) and link people to a company account.", "\"Companies\" lists everyone who flies for one company."],
  },
  reports: {
    mn: ["Хугацааг сонгоод сар бүрийн тоог харна.", "Үнийн дүн нь зөвхөн ажилтны оруулсан саналаас гарна, тооцоолсон дүн биш.", "\"Excel-д татах\" нь сар бүрийн хүснэгтийг файл болгоно."],
    en: ["Pick a period to see the monthly figures.", "Offer values only come from amounts staff entered; nothing is estimated.", "\"Download for Excel\" saves the monthly table as a file."],
  },
  website: {
    mn: ["Зүүн талаас хуудсаа сонгоно. Хуудсан дээрх текст, зураг дээр дарж засна.", "Хуудасны доод самбараас \"Нийтлэх\" дарахад зочдод харагдана.", "Баруун талын жагсаалтад хэсгийг чирж дарааллыг өөрчилнө. Унтраавал сайтаас шууд нуугдана."],
    en: ["Pick a page on the left, then click a text or photo on it to edit.", "Press Publish in the bar at the bottom of the page to show it to visitors.", "Drag a section in the list on the right to change the order. Switch it off to hide it from the site straight away."],
  },
  media: {
    mn: ["\"Файл байршуулах\" дарж зураг, бичлэг нэмнэ; зураг автоматаар шахагдана.", "\"Ашиглагдаагүй\" шүүлтүүр хаана ч ашиглаагүй файлыг харуулна.", "Хуудсанд байрлуулахдаа \"Зураг\" хэсэг эсвэл вэбсайт засварлагчийг ашиглана."],
    en: ["\"Upload a file\" adds photos and videos; photos are compressed for you.", "The \"Not used\" filter shows files no page uses.", "To place a file on a page, use Photos or the website editor."],
  },
  seo: {
    mn: ["Хуудас, хэлээ сонгоод гарчиг, тайлбар бичнэ.", "Хоосон үлдээвэл хуудасны өөрийн текст хэвээр байна.", "Доорх жишээ Google-д хэрхэн харагдахыг үзүүлнэ."],
    en: ["Pick a page and a language, then write the title and description.", "Leave them blank to keep the page's own text.", "The preview shows roughly how Google will display it."],
  },
  banner: {
    mn: ["Хоёр хэлээр бичээд \"Сайтад харуулах\"-ыг сонгоно.", "Эхлэх, дуусах хугацаа тавибал тэр хооронд л харагдана.", "Зочин хааж болно; текстийг өөрчлөхөд дахин харагдана."],
    en: ["Write it in both languages and tick \"Show on the site\".", "With a start and end set, it only shows between them.", "Visitors can close it; changing the text shows it to them again."],
  },
  content: {
    mn: ["Хуудас бүрийн текстийг энд засна; хоосон үлдээвэл анхны текст гарна.", "Хадгалсны дараа сайт шууд шинэчлэгдэнэ. \"Түүх\"-ээс өмнөх хувилбарыг сэргээнэ."],
    en: ["Edit each page's text here; leaving a field blank shows the built-in text.", "The site updates when you save. Restore an earlier version from History."],
  },
  photos: {
    mn: ["Зураг бүрт гол цэгийг тохируулахад жижиг дэлгэц дээр ч зөв тайрагдана.", "Зургийн тайлбарыг хоёр хэлээр бичнэ (хараагүй хүмүүст уншигдана)."],
    en: ["Set each photo's focus point so it crops well on small screens.", "Write the photo description in both languages (read aloud to blind visitors)."],
  },
  hr: {
    mn: ["Анкет бүрийн төлөвийг өөрчилж, тэмдэглэл үлдээнэ.", "Ажлын зар нийтлэх, хаах, ажилтны жагсаалтыг энд хөтөлнө."],
    en: ["Change each application's status and leave notes.", "Publish or close job postings and keep the staff list here."],
  },
  users: {
    mn: ["Шинэ ажилтанд и-мэйлээр эрх нээж, үүргийг сонгоно.", "Хүнийг устгахын оронд идэвхгүй болгоно; түүх хадгалагдана."],
    en: ["Give a new colleague access by email and choose their role.", "Deactivate people rather than deleting them; their history is kept."],
  },
  settings: {
    mn: ["\"Холболтууд\" хэсэгт и-мэйл, SMS, Telegram ажиллаж байгааг шалгаж, туршилтын мессеж илгээнэ.", "\"Илгээсэн мессеж\"-ээс илгээгдээгүйг дахин илгээнэ.", "\"Өөрчлөлтийн бүртгэл\" хэн юу өөрчилснийг харуулна."],
    en: ["\"Integrations\" checks email, SMS and Telegram and can send a test.", "\"Sent messages\" lets you retry one that failed.", "\"Audit log\" shows who changed what."],
  },
};

const words = {
  mn: { title: "Хэрхэн ажилладаг вэ", show: "Тусламж", hide: "Хаах" },
  en: { title: "How this works", show: "Help", hide: "Close" },
};

const KEY = "ajet-admin-help-closed";
const readClosed = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; } };
const writeClosed = (value: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage blocked */ } };

export default function HelpTips({ screen, locale }: { screen: string; locale: TextLocale }) {
  const [closed, setClosed] = useState<string[] | null>(null);
  useEffect(() => { const timer = setTimeout(() => setClosed(readClosed()), 0); return () => clearTimeout(timer); }, []);
  const list = tips[screen]?.[locale];
  if (!list || closed === null) return null;
  const w = words[locale];
  const set = (next: string[]) => { writeClosed(next); setClosed(next); };
  if (closed.includes(screen)) {
    return <button type="button" className="admin-help__open" onClick={() => set(closed.filter((item) => item !== screen))}>? {w.show}</button>;
  }
  return (
    <aside className="admin-help" aria-label={w.title}>
      <div className="admin-help__head"><strong>{w.title}</strong><button type="button" className="admin-link" onClick={() => set([...closed, screen])}>{w.hide}</button></div>
      <ol>{list.map((tip) => <li key={tip}>{tip}</li>)}</ol>
    </aside>
  );
}
