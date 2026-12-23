"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import AdminIcon from "@/components/AdminIcon";
import EmailComposer from "@/components/EmailComposer";
import TodayPanel from "@/components/TodayPanel";
import HelpTips from "@/components/HelpTips";
import AdminTopTools from "@/components/AdminTopTools";
import RequestWorkspace from "@/components/RequestWorkspace";
import { serviceName } from "@/lib/journey";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { previewCopy, previewQuotes } from "@/lib/admin-preview";
import { cmsFields } from "@/lib/cms-fields";
import { uiTextFields, uiTextSection } from "@/lib/ui-text-catalog";
import type { TextLocale } from "@/lib/i18n";
import { adminConfirm, adminStatusText, adminText, cmsFieldText, cmsSectionHelp, cmsSectionText } from "@/lib/admin-dictionary";
import ImagePicker from "@/components/ImagePicker";
import AdminHistory from "@/components/AdminHistory";
import { FlightBaselineEditor, FlightCompletionScreen } from "@/components/FlightOperationsAdmin";
import { defaultMediaSlots, mediaUrl, slotStill, type MediaSlot } from "@/lib/media";
import { photoLabels as slotLabels } from "@/lib/photo-slots";
import { minorToMajor } from "@/lib/money";
import type { AdminAircraft, AdminDestination, AdminQuote, DispatchAircraft, QuoteHistory, QuoteRevision } from "@/lib/admin-types";
import type { AdminRole } from "@/lib/admin";
import { formatShortDay, formatShortMoment } from "@/lib/format";
import { DEPARTURE_TIMES, helicoptersNeeded } from "@/lib/flight-locations";

// Screens other than Today and the requests are loaded when first opened, so a phone on mobile data downloads only
// what it shows.
const EmailTemplatesAdmin = dynamic(() => import("@/components/EmailTemplatesAdmin"));
const MyProfile = dynamic(() => import("@/components/MyProfile"));
const FlightCalendar = dynamic(() => import("@/components/FlightCalendar"));
const FlightSchedule = dynamic(() => import("@/components/FlightSchedule"));
const CoordinateTool = dynamic(() => import("@/components/CoordinateTool"), { ssr: false });
const SettingsAdmin = dynamic(() => import("@/components/SettingsAdmin"));
const ReportsAdmin = dynamic(() => import("@/components/ReportsAdmin"));
const WebsiteEditor = dynamic(() => import("@/components/WebsiteEditor"));
const MediaLibrary = dynamic(() => import("@/components/MediaLibrary"));
const SeoAdmin = dynamic(() => import("@/components/SeoAdmin"));
const BannerAdmin = dynamic(() => import("@/components/BannerAdmin"));
const BlogAdmin = dynamic(() => import("@/components/BlogAdmin"));
const ServicesAdmin = dynamic(() => import("@/components/ServicesAdmin"));
const ShopAdmin = dynamic(() => import("@/components/ShopAdmin"));
const InboxAdmin = dynamic(() => import("@/components/InboxAdmin"));
const AdminUsers = dynamic(() => import("@/components/AdminUsers"));
const NotificationsAdmin = dynamic(() => import("@/components/NotificationsAdmin"));
const CustomersAdmin = dynamic(() => import("@/components/CustomersAdmin"));
const HrAdmin = dynamic(() => import("@/components/HrAdmin"));
const RoutesAdmin = dynamic(() => import("@/components/RoutesAdmin"));

type Tab = "today" | "calendar" | "schedule" | "coordinates" | "reports" | "website" | "media" | "seo" | "banner" | "blog" | "services" | "shop" | "inbox" | "content" | "photos" | "prices" | "aircraft" | "destinations" | "routes" | "quotes" | "customers" | "hr" | "flights" | "users" | "notifications" | "templates" | "settings" | "profile";
type CopyResponse = { values: Record<TextLocale, Record<string, string>> };
type ItemsResponse<T> = { items: T[] };
type AdminPhoto = MediaSlot & { updatedAt?: string; previous?: Partial<MediaSlot> | null; previousRevisionId?: number | null };
type AdminPrice = {
  id: string; kind: "route" | "hourly" | "membership" | "other"; labelMn: string; labelEn: string;
  noteMn: string; noteEn: string; amountMinor: number; currency: string;
  unit: "per_flight" | "per_hour" | "per_package"; destinationId: string | null;
  aircraftId: string | null; isPublished: boolean; orderIndex: number; updatedAt?: string;
};
type PriceDraft = Omit<AdminPrice, "amountMinor"> & { amount: string };
type QuotePriceSuggestion = {
  id: string; label_mn: string; label_en: string; amount_minor: number; currency: string;
  destination_id: string | null; destination_mn: string | null; destination_en: string | null;
};

/** A request taken by phone, as typed into the admin before it is saved. */
type PhoneDraft = {
  locale: TextLocale; service: "charter" | "catering" | "photography" | "vehicle"; name: string; phone: string; email: string; org: string;
  from: string; to: string; roundTrip: boolean; date: string; time: string; pax: string; notes: string;
};
const blankPhoneDraft = (): PhoneDraft => ({ locale: "mn", service: "charter", name: "", phone: "", email: "", org: "", from: "", to: "", roundTrip: false, date: "", time: "", pax: "1", notes: "" });
/** The steps a request normally goes through, in order (declined, expired and closed end it early). */
const requestSteps = ["requested", "in_review", "quoted", "approved", "confirmed", "completed"] as const;

const allTabs: { id: Tab; label: Parameters<typeof adminText>[1] }[] = [
  { id: "today", label: "today" },
  { id: "content", label: "content" },
  { id: "photos", label: "photos" },
  { id: "prices", label: "prices" },
  { id: "aircraft", label: "aircraft" },
  { id: "destinations", label: "destinations" },
  { id: "routes", label: "routes" },
  { id: "quotes", label: "quotes" },
  { id: "inbox", label: "inbox" },
  { id: "calendar", label: "calendar" },
  { id: "schedule", label: "schedule" },
  { id: "coordinates", label: "coordinates" },
  { id: "customers", label: "customers" },
  { id: "reports", label: "reports" },
  { id: "website", label: "website" },
  { id: "media", label: "media" },
  { id: "seo", label: "seo" },
  { id: "banner", label: "banner" },
  { id: "services", label: "services" },
  { id: "shop", label: "shop" },
  { id: "blog", label: "blog" },
  { id: "hr", label: "hr" },
  { id: "flights", label: "flights" },
  { id: "users", label: "users" },
  { id: "notifications", label: "notifications" },
  { id: "templates", label: "templates" },
  { id: "settings", label: "settings" },
  { id: "profile", label: "profile" },
];
/** The sidebar groups: what a person looks for ("my requests") rather than a flat list of screens. */
const tabSections: { id: string; label: { mn: string; en: string }; tabs: Tab[] }[] = [
  { id: "start", label: { mn: "Эхлэл", en: "Start" }, tabs: ["today"] },
  { id: "requests", label: { mn: "Хүсэлт ба үйлчлүүлэгч", en: "Requests & customers" }, tabs: ["quotes", "inbox", "calendar", "schedule", "coordinates", "customers", "flights", "reports"] },
  { id: "website", label: { mn: "Вэбсайт", en: "Website" }, tabs: ["website", "content", "photos", "services", "shop", "media", "blog", "seo", "banner"] },
  { id: "catalog", label: { mn: "Нисдэг тэрэг ба үнэ", en: "Fleet & prices" }, tabs: ["aircraft", "destinations", "routes", "prices"] },
  { id: "team", label: { mn: "Баг", en: "Team" }, tabs: ["hr", "users"] },
  { id: "system", label: { mn: "Тохиргоо", en: "Settings" }, tabs: ["notifications", "templates", "settings"] },
  { id: "me", label: { mn: "Би", en: "Me" }, tabs: ["profile"] },
];
/** Offers expire at the end of a day: the local date `days` from now at 23:59, as the datetime-local input expects. */
function expiryIn(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T23:59`;
}
const blankAircraft = (orderIndex: number): AdminAircraft => ({
  id: "", name: "", descriptionMn: "", descriptionEn: "", seats: null,
  rangeKm: null, cruiseKmh: null, payloadKg: null, imageKey: null,
  focalX: 50, focalY: 50, altMn: "", altEn: "",
  specificationSource: "", specificationsVerified: false, orderIndex, isPublished: true,
});
const blankDestination = (orderIndex: number): AdminDestination => ({
  id: "", nameMn: "", nameEn: "", descriptionMn: "", descriptionEn: "",
  latitude: 47.92, longitude: 106.92, imageKey: null, coordinateSource: "",
  focalX: 50, focalY: 50, altMn: "", altEn: "",
  coordinatesVerified: false, orderIndex, isPublished: true,
});

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) {
    const message = isObject(body) && typeof body.error === "string" ? body.error : "The request failed.";
    throw new Error(message);
  }
  if (!isObject(body) || body.ok !== true) {
    const message = isObject(body) && typeof body.error === "string" ? body.error : "The request failed.";
    throw new Error(message);
  }
  return body as T;
}

function createSlug(name: string, prefix: string) {
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function numberValue(value: string) {
  return value === "" ? null : Number(value);
}

function formatAmount(minor: number, currency: string, locale: string) {
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(locale === "mn" ? "mn-MN" : "en-US", { style: "currency", currency })
    .format(minor / (10 ** digits));
}

export default function AdminDashboard({ email, role, extraRoles = [], logoutUrl, preview = false, devSignIn = false, demo = false }: { email: string; role: AdminRole; extraRoles?: AdminRole[]; logoutUrl: string; preview?: boolean; devSignIn?: boolean; demo?: boolean }) {
  // What this person may do: owners everything, others their main role plus any combined (extra) roles. The server
  // checks the same rules on every request (lib/admin-api.ts); this only decides which screens to show.
  const can = (wanted: AdminRole) => role === "owner" || role === wanted || extraRoles.includes(wanted);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  async function adminRequest<T>(url: string, init?: RequestInit): Promise<T> {
    if (!preview) return request<T>(url, init);
    if (init?.method && init.method !== "GET") throw new Error("Design preview: changes are disabled. Open the authenticated admin to save.");
    const section = url.split("?")[0].split("/").pop();
    const response = section === "content" ? { ok: true, values: previewCopy }
      : section === "quotes" ? { ok: true, items: previewQuotes, revisions: [], history: [], aircraft: [], publishedPrices: [] }
      : section === "photos" ? { ok: true, items: defaultMediaSlots }
      : { ok: true, items: [] };
    return response as T;
  }
  /** The request whose email form is open. */
  const [mailQuoteId, setMailQuoteId] = useState("");
  /** The request the Coordinates screen opens with (from a request page). */
  const [coordinateId, setCoordinateId] = useState("");
  /** The request shown on its own page (empty: the list). */
  const [detailId, setDetailId] = useState("");
  const [phoneDraft, setPhoneDraft] = useState<PhoneDraft | null>(null);
  const [tab, setTab] = useState<Tab>(!preview ? "today" : role === "content_editor" ? "content" : role === "hr" ? "hr" : "quotes");
  /** Phones: the menu opens as a sheet over the page. */
  const [menuOpen, setMenuOpen] = useState(false);
  /** Menu groups the person closed (remembered in this browser); the group of the open screen is always shown. */
  // Less-used groups start closed so the menu reads as a short list; what the person opens or closes is remembered.
  const [closedGroups, setClosedGroups] = useState<string[]>(["catalog", "team", "system"]);
  useEffect(() => {
    const timer = setTimeout(() => { try { const saved = localStorage.getItem("ajet-admin-closed-groups"); if (saved) setClosedGroups(JSON.parse(saved) as string[]); } catch { /* storage blocked */ } }, 0);
    return () => clearTimeout(timer);
  }, []);
  const toggleGroup = (id: string) => setClosedGroups((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    try { localStorage.setItem("ajet-admin-closed-groups", JSON.stringify(next)); } catch { /* storage blocked */ }
    return next;
  });
  const [locale, setLocale] = useState<TextLocale>(preview ? "en" : "mn");
  /** Today's date in Ulaanbaatar (YYYY-MM-DD), to flag requests whose flight date has passed. */
  const todayInUlaanbaatar = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" }).format(new Date());
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The account menu in the header (who is signed in, Recruitment, View site, Sign out) closes on a click elsewhere or Escape.
  const accountRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => { const box = accountRef.current; if (box?.open && !box.contains(event.target as Node)) box.open = false; };
    const escape = (event: KeyboardEvent) => { const box = accountRef.current; if (event.key === "Escape" && box?.open) { box.open = false; box.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  const firstView = useRef(true);
  /** Becomes true once the address has been read, so the first render cannot overwrite a link someone opened. */
  const urlRead = useRef(false);

  // The open screen and request live in the address (?view=quotes&request=Q-...), so Back, refresh, bookmarks and a link
  // sent to a colleague all land on the same place. Read on arrival and on Back/Forward, then written on every change.
  useEffect(() => {
    if (preview) return;
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      const view = params.get("view");
      setTab(allTabs.some((item) => item.id === view) ? view as Tab : "today");
      setDetailId(params.get("request") ?? "");
      setMenuOpen(false);
      urlRead.current = true;
    };
    const timer = setTimeout(read, 0);
    window.addEventListener("popstate", read);
    return () => { clearTimeout(timer); window.removeEventListener("popstate", read); };
  }, [preview]);
  useEffect(() => {
    if (preview || !urlRead.current) return;
    const params = new URLSearchParams(window.location.search);
    if (tab === "today") params.delete("view"); else params.set("view", tab);
    if (tab === "quotes" && detailId) params.set("request", detailId); else params.delete("request");
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.pushState(null, "", next);
    // A new screen or request starts at the top, with focus on its title for keyboard and screen-reader users.
    if (firstView.current) { firstView.current = false; return; }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [tab, detailId, preview]);
  // The page language follows the language switch (the browser tab title is the <title> rendered below).
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  // The phone menu: focus moves into it on opening, and Escape closes it.
  useEffect(() => {
    if (!menuOpen) return;
    document.querySelector<HTMLElement>("#admin-menu [aria-current=\"page\"], #admin-menu button")?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [viewPath, setViewPath] = useState("/mn");
  const [copy, setCopy] = useState<Record<TextLocale, Record<string, string | null>>>({ mn: {}, en: {} });
  const [savedCopy, setSavedCopy] = useState<Record<TextLocale, Record<string, string | null>>>({ mn: {}, en: {} });
  // "All other text" groups render their fields only once opened (about a thousand strings in all).
  const [openUiGroups, setOpenUiGroups] = useState<string[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [photoForm, setPhotoForm] = useState<AdminPhoto | null>(null);
  const [revisionRefresh, setRevisionRefresh] = useState(0);
  const [prices, setPrices] = useState<AdminPrice[]>([]);
  const [priceForm, setPriceForm] = useState<PriceDraft | null>(null);
  const [priceDestinations, setPriceDestinations] = useState<AdminDestination[]>([]);
  const [aircraft, setAircraft] = useState<AdminAircraft[]>([]);
  const [destinations, setDestinations] = useState<AdminDestination[]>([]);
  const [quotes, setQuotes] = useState<AdminQuote[]>([]);
  const [revisions, setRevisions] = useState<QuoteRevision[]>([]);
  const [history, setHistory] = useState<QuoteHistory[]>([]);
  const [dispatchAircraft, setDispatchAircraft] = useState<DispatchAircraft[]>([]);
  const [publishedPrices, setPublishedPrices] = useState<QuotePriceSuggestion[]>([]);
  const [quoteFormId, setQuoteFormId] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteCurrency, setQuoteCurrency] = useState("");
  const [quoteTerms, setQuoteTerms] = useState("");
  const [quoteExpiry, setQuoteExpiry] = useState("");
  /** Offers can only go out when the email service is set up (from the quotes API); the form says so up front. */
  const [emailReady, setEmailReady] = useState(true);
  /** The offer form's second step: the staff member reads the offer as the client will get it, then sends. */
  const [quoteReview, setQuoteReview] = useState(false);
  const [confirmation, setConfirmation] = useState<Record<string, { aircraftId: string; secondAircraftId?: string; note: string; approved: boolean; startTime?: string; endDate?: string; endTime?: string }>>({});
  const [aircraftForm, setAircraftForm] = useState<AdminAircraft | null>(null);
  const [destinationForm, setDestinationForm] = useState<AdminDestination | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const load = async () => {
      try {
        if (tab === "content") {
          const response = await adminRequest<CopyResponse>("/api/admin/content");
          const next = { mn: { ...response.values.mn }, en: { ...response.values.en } };
          if (active) {
            setCopy(next);
            setSavedCopy({ mn: { ...next.mn }, en: { ...next.en } });
          }
        } else if (tab === "photos") {
          const response = await adminRequest<ItemsResponse<AdminPhoto>>("/api/admin/photos");
          if (active) setPhotos(response.items.length ? response.items : defaultMediaSlots);
        } else if (tab === "prices") {
          const [priceResponse, destinationResponse] = await Promise.all([
            adminRequest<ItemsResponse<AdminPrice>>("/api/admin/prices"),
            adminRequest<ItemsResponse<AdminDestination>>("/api/admin/destinations"),
          ]);
          if (active) {
            setPrices(priceResponse.items);
            setPriceDestinations(destinationResponse.items);
          }
        } else if (tab === "aircraft") {
          const response = await adminRequest<ItemsResponse<AdminAircraft>>("/api/admin/aircraft");
          if (active) setAircraft(response.items);
        } else if (tab === "destinations") {
          const response = await adminRequest<ItemsResponse<AdminDestination>>("/api/admin/destinations");
          if (active) setDestinations(response.items);
        } else if (tab === "quotes" || tab === "coordinates") {
          const response = await adminRequest<ItemsResponse<AdminQuote> & {
            revisions: QuoteRevision[];
            history: QuoteHistory[];
            aircraft: DispatchAircraft[];
            publishedPrices: QuotePriceSuggestion[];
            emailReady?: boolean;
          }>("/api/admin/quotes");
          if (active) {
            setQuotes(response.items);
            setRevisions(response.revisions);
            setHistory(response.history);
            setDispatchAircraft(response.aircraft);
            setPublishedPrices(response.publishedPrices);
            setEmailReady(response.emailReady !== false);
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load this section.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [tab, revisionRefresh]);

  const hasUnsavedCopy = (["mn", "en"] as const).some((language) =>
    [...new Set([...Object.keys(copy[language]), ...Object.keys(savedCopy[language])])].some(
      (key) => (copy[language][key] ?? null) !== (savedCopy[language][key] ?? null),
    ),
  );

  useEffect(() => {
    if (!hasUnsavedCopy) return;
    const protectChanges = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", protectChanges);
    return () => window.removeEventListener("beforeunload", protectChanges);
  }, [hasUnsavedCopy]);

  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      for (const language of ["mn", "en"] as const) {
        await adminRequest("/api/admin/content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: language, values: Object.fromEntries(Object.entries(copy[language]).map(([key, value]) => [key, value?.trim() ? value : null])) }),
        });
      }
      setSavedCopy({ mn: { ...copy.mn }, en: { ...copy.en } });
      setNotice(adminText(locale, "saved"));
      setViewPath(`/${locale}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function savePhoto(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      if (!photoForm) return;
      setBusy(true);
      setError("");
      setNotice("");
      try {
        await adminRequest("/api/admin/photos", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: photoForm.key,
            imageKey: photoForm.imageKey,
            posterKey: photoForm.posterKey,
            focalX: photoForm.focalX,
            focalY: photoForm.focalY,
            altMn: photoForm.alt.mn,
            altEn: photoForm.alt.en,
            creditText: photoForm.creditText,
            creditUrl: photoForm.creditUrl,
          }),
        });
        const response = await adminRequest<ItemsResponse<AdminPhoto>>("/api/admin/photos");
        setPhotos(response.items);
        setPhotoForm(null);
        setNotice(adminText(locale, "saved"));
        setViewPath(`/${locale}`);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
      } finally {
        setBusy(false);
      }
  }

  function updatePhoto(value: { imageKey: string | null; posterKey: string | null; focalX: number; focalY: number; altMn: string; altEn: string }) {
      setPhotoForm((current) => {
        if (!current) return current;
        // A newly uploaded file replaces the old one, so the old file's credit no longer applies.
        const replaced = value.imageKey !== null && value.imageKey !== current.imageKey;
        return {
        ...current,
        imageKey: value.imageKey ?? current.imageKey,
        posterKey: value.imageKey ? value.posterKey : current.posterKey,
        creditText: replaced ? "" : current.creditText,
        creditUrl: replaced ? "" : current.creditUrl,
        focalX: value.focalX,
        focalY: value.focalY,
        alt: { mn: value.altMn, en: value.altEn },
        };
      });
  }

  async function restorePreviousPhoto(item: AdminPhoto) {
    if (!item.previousRevisionId || !window.confirm(adminText(locale, "restoreConfirm").replace("{name}", photoLabel(item.key)))) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("/api/admin/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", entityType: "photo", entityId: item.key, revisionId: item.previousRevisionId }),
      });
      const response = await adminRequest<ItemsResponse<AdminPhoto>>("/api/admin/photos");
      setPhotos(response.items);
      setPhotoForm(null);
      setNotice(adminText(locale, "saved"));
      setViewPath(`/${locale}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function savePrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!priceForm) return;
    const id = priceForm.id || `${createSlug(priceForm.labelEn, "price")}-${crypto.randomUUID().slice(0, 6)}`;
    const amount = priceForm.amount.trim();
    const old = prices.find((item) => item.id === priceForm.id);
    const oldText = old ? formatAmount(old.amountMinor, old.currency, locale) : "—";
    const currency = priceForm.currency.toUpperCase();
    const nextNumber = Number(amount);
    let nextMinor = Number.NaN;
    try {
      const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
      nextMinor = Math.round(nextNumber * (10 ** digits));
    } catch {
      setError(adminText(locale, "invalidCurrencyCode"));
      return;
    }
    const nextText = Number.isSafeInteger(nextMinor)
      ? formatAmount(nextMinor, currency, locale)
      : amount;
    const prompt = locale === "mn"
      ? `${adminText(locale, "priceWas")}: ${oldText}\n${adminText(locale, "priceNow")}: ${nextText}\n${adminText(locale, "confirmPrice")}`
      : `${adminText(locale, "priceWas")}: ${oldText}\n${adminText(locale, "priceNow")}: ${nextText}\n${adminText(locale, "confirmPrice")}`;
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("/api/admin/prices", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...priceForm, id, amount, currency }),
      });
      const response = await adminRequest<ItemsResponse<AdminPrice>>("/api/admin/prices");
      setPrices(response.items);
      setPriceForm(null);
      setNotice(adminText(locale, "saved"));
      setViewPath(priceForm.destinationId ? `/${locale}/estimate` : `/${locale}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  function createPriceDraft(item?: AdminPrice): PriceDraft {
    return item
      ? { ...item, amount: String(minorToMajor(item.amountMinor, item.currency)) }
      : {
        id: "", kind: "route", labelMn: "", labelEn: "", noteMn: "", noteEn: "",
        amount: "", currency: "MNT", unit: "per_flight", destinationId: null,
        aircraftId: null, isPublished: false, orderIndex: prices.length,
      };
  }

  async function movePrice(item: AdminPrice, direction: -1 | 1) {
    const ordered = [...prices].sort((a, b) => a.orderIndex - b.orderIndex);
    const index = ordered.findIndex((price) => price.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    const swapped = [...ordered];
    [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
    setBusy(true);
    try {
      await adminRequest("/api/admin/prices", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reorder",
          items: swapped.map((price, orderIndex) => ({ id: price.id, orderIndex })),
        }),
      });
      const response = await adminRequest<ItemsResponse<AdminPrice>>("/api/admin/prices");
      setPrices(response.items);
      setNotice(adminText(locale, "saved"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function saveAircraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!aircraftForm) return;
    const item = {
      ...aircraftForm,
      id: aircraftForm.id || `${createSlug(aircraftForm.name, "aircraft")}-${crypto.randomUUID().slice(0, 6)}`,
      altMn: aircraftForm.altMn || aircraftForm.name,
      altEn: aircraftForm.altEn || aircraftForm.name,
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("/api/admin/aircraft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const response = await adminRequest<ItemsResponse<AdminAircraft>>("/api/admin/aircraft");
      setAircraft(response.items);
      setAircraftForm(null);
      setNotice(adminText(locale, "saved"));
      setViewPath(`/${locale}/fleet`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function saveDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!destinationForm) return;
    const item = {
      ...destinationForm,
      id: destinationForm.id || `${createSlug(destinationForm.nameEn, "destination")}-${crypto.randomUUID().slice(0, 6)}`,
      altMn: destinationForm.altMn || destinationForm.nameMn,
      altEn: destinationForm.altEn || destinationForm.nameEn,
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("/api/admin/destinations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const response = await adminRequest<ItemsResponse<AdminDestination>>("/api/admin/destinations");
      setDestinations(response.items);
      setDestinationForm(null);
      setNotice(adminText(locale, "saved"));
      setViewPath(`/${locale}/estimate`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(kind: "aircraft" | "destinations", id: string, name: string, permanent = false) {
    const confirmText = permanent
      ? adminConfirm(locale, "permanentConfirm", name)
      : adminConfirm(locale, "hideConfirm", name);
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(`/api/admin/${kind}?id=${encodeURIComponent(id)}${permanent ? "&permanent=true" : ""}`, { method: "DELETE" });
      if (kind === "aircraft") {
        const response = await adminRequest<ItemsResponse<AdminAircraft>>("/api/admin/aircraft");
        setAircraft(response.items);
      } else {
        const response = await adminRequest<ItemsResponse<AdminDestination>>("/api/admin/destinations");
        setDestinations(response.items);
      }
      setNotice(adminText(locale, permanent ? "permanentDelete" : "hide"));
      setViewPath(`/${locale}${kind === "aircraft" ? "/fleet" : "/estimate"}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this item.");
    } finally {
      setBusy(false);
    }
  }

  async function quoteAction(body: Record<string, unknown>) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await adminRequest<{ status?: string; notificationPending?: boolean }>("/api/admin/quotes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const response = await adminRequest<ItemsResponse<AdminQuote> & {
        revisions: QuoteRevision[];
        history: QuoteHistory[];
        aircraft: DispatchAircraft[];
        publishedPrices: QuotePriceSuggestion[];
      }>("/api/admin/quotes");
      setQuotes(response.items);
      setRevisions(response.revisions);
      setHistory(response.history);
      setDispatchAircraft(response.aircraft);
      setPublishedPrices(response.publishedPrices);
      if (result.notificationPending) {
        setError(adminText(locale, "notificationWarning"));
      } else {
        setNotice(adminText(locale, "flightStatusSaved"));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  async function issueQuote(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (!quoteReview) { setQuoteReview(true); return; }
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await adminRequest<{ revision: number }>("/api/admin/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          amount: quoteAmount,
          currency: quoteCurrency.toUpperCase(),
          terms: quoteTerms,
          expiresAt: new Date(quoteExpiry).toISOString(),
        }),
      });
      setQuoteFormId("");
      setQuoteReview(false);
      setQuoteAmount("");
      setQuoteCurrency("");
      setQuoteTerms("");
      setQuoteExpiry("");
      setNotice(adminText(locale, "quoteSent").replace("{revision}", String(result.revision)));
      const response = await adminRequest<ItemsResponse<AdminQuote> & {
        revisions: QuoteRevision[];
        history: QuoteHistory[];
        aircraft: DispatchAircraft[];
        publishedPrices: QuotePriceSuggestion[];
      }>("/api/admin/quotes");
      setQuotes(response.items);
      setRevisions(response.revisions);
      setHistory(response.history);
      setDispatchAircraft(response.aircraft);
      setPublishedPrices(response.publishedPrices);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : adminText(locale, "failed"));
    } finally {
      setBusy(false);
    }
  }

  function matchingPrice(item: AdminQuote): QuotePriceSuggestion | undefined {
      const destination = item.destination.trim().toLocaleLowerCase();
      return publishedPrices.find((price) => price.destination_id !== null && (
        price.destination_mn?.trim().toLocaleLowerCase() === destination ||
        price.destination_en?.trim().toLocaleLowerCase() === destination ||
        price.label_mn.trim().toLocaleLowerCase() === destination ||
        price.label_en.trim().toLocaleLowerCase() === destination
      ));
  }

  function startQuote(item: AdminQuote) {
      const suggestion = matchingPrice(item);
      setQuoteReview(false);
      setQuoteFormId(quoteFormId === item.id ? "" : item.id);
      if (quoteFormId !== item.id && !quoteExpiry) setQuoteExpiry(expiryIn(7));
      if (quoteFormId === item.id) return;
      if (!suggestion) {
        setQuoteAmount("");
        setQuoteCurrency("MNT");
        return;
      }
      const digits = new Intl.NumberFormat("en", { style: "currency", currency: suggestion.currency })
        .resolvedOptions().maximumFractionDigits ?? 2;
      setQuoteAmount(minorToMajor(suggestion.amount_minor, suggestion.currency).toFixed(digits));
      setQuoteCurrency(suggestion.currency);
  }

  const tabs = allTabs.filter((item) => {
    // The start page, the profile and the email templates need the live server, so they are not in the design preview.
    if (item.id === "today" || item.id === "profile") return !preview;
    if (item.id === "templates" || item.id === "settings") return !preview && role === "owner";
    if (item.id === "calendar" || item.id === "schedule" || item.id === "coordinates" || item.id === "reports" || item.id === "inbox") return !preview && can("dispatcher");
    if (item.id === "website" || item.id === "media" || item.id === "seo" || item.id === "banner" || item.id === "blog" || item.id === "services" || item.id === "shop") return !preview && can("content_editor");
    return (role === "owner" && (!preview || (item.id !== "flights" && item.id !== "customers" && item.id !== "hr" && item.id !== "users" && item.id !== "notifications"))) ||
      (!preview && can("hr") && item.id === "hr") ||
      (!preview && can("dispatcher") && (item.id === "quotes" || item.id === "flights" || item.id === "customers")) ||
      (can("content_editor") && item.id !== "quotes" && item.id !== "customers" && item.id !== "hr" && item.id !== "flights" && item.id !== "users" && item.id !== "notifications");
  });
  const searchable = ["quotes", "content", "photos", "prices", "aircraft", "destinations"].includes(tab);
  const orderedPhotos = [...photos].sort((left, right) =>
    defaultMediaSlots.findIndex((item) => item.key === left.key) -
    defaultMediaSlots.findIndex((item) => item.key === right.key),
  );
  /** The plain name of a photo slot ("Home: top photo"), from lib/photo-slots.ts; an unlisted slot shows its key. */
  const photoLabel = (key: string) => slotLabels[key]?.[locale] ?? key;

  /** Opens a screen; `filter` is the request status to show first (used by the Today page). */
  function openTab(next: Tab, filter = "all") {
    if (tab === "content" && hasUnsavedCopy && !window.confirm(adminText(locale, "contentUnsaved"))) return;
    setTab(next); setQuery(""); setStatusFilter(filter); setServiceFilter("all"); setNotice(""); setMenuOpen(false);
    if (next !== "quotes") setDetailId("");
  }

  const matchesQuery = (value: string) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const visibleQuotes = quotes.filter((item) => (serviceFilter === "all" || (item.service ?? "charter") === serviceFilter) && (statusFilter === "all" || item.status === statusFilter) && matchesQuery([item.name, item.id, item.email, item.phone, item.origin, item.destination, item.organization].join(" ")));
  // The workflow buttons and forms of one request, used both in the list and on its own page.
  const workflowActions = (item: AdminQuote, showStatus = true) => {
    // The time the flight will hold its helicopter: by default the requested departure (or 09:00) for three hours, within 05:00–19:00.
    const startDefault = DEPARTURE_TIMES.includes(item.flight_time) ? item.flight_time : "09:00";
    const endDefault = DEPARTURE_TIMES[Math.min(DEPARTURE_TIMES.indexOf(startDefault) + 6, DEPARTURE_TIMES.length - 1)];
    const confirm = { startTime: startDefault, endDate: item.flight_date, endTime: endDefault, ...(confirmation[item.id] ?? { aircraftId: "", note: "", approved: false }) };
    const bothHelicopters = helicoptersNeeded(item.passengers) > 1;
    return (
      <>
        {showStatus && <strong className={`request-status status-${item.status}`}>{adminStatusText(locale, item.status)}</strong>}
        {item.status === "requested" && <button type="button" className="btn sm" disabled={busy} onClick={() => void quoteAction({ action: "review", id: item.id })}>{adminText(locale, "startReview")}</button>}
        {(item.status === "in_review" || item.status === "quoted") && (
          <button type="button" className={item.status === "in_review" ? "btn sm" : "admin-link"} aria-expanded={quoteFormId === item.id} onClick={() => startQuote(item)}>
            {item.status === "quoted" ? adminText(locale, "issueRevision") : adminText(locale, "prepareQuote")}
          </button>
        )}
        {item.status === "approved" && (
          <div className="admin-workflow-actions">
            {(!item.service || item.service === "charter") && <label>{adminText(locale, "assignAircraft")}
              <select value={confirm.aircraftId} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, aircraftId: event.target.value } }))}>
                <option value="">{adminText(locale, "selectVerifiedAircraft")}</option>
                {dispatchAircraft.filter((aircraftItem) => aircraftItem.seats !== null && (bothHelicopters || aircraftItem.seats >= item.passengers)).map((aircraftItem) =>
                  <option value={aircraftItem.id} key={aircraftItem.id}>{aircraftItem.name} · {aircraftItem.seats} {adminText(locale, "seatsUnit")}</option>)}
              </select>
            </label>
            }
            {/* 9 to 16 people fly in both helicopters (8 seats each): the second one holds the same booked time. */}
            {bothHelicopters && <label>{adminText(locale, "secondAircraft")}
              <select value={confirm.secondAircraftId ?? ""} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, secondAircraftId: event.target.value } }))}>
                <option value="">{adminText(locale, "selectVerifiedAircraft")}</option>
                {dispatchAircraft.filter((aircraftItem) => aircraftItem.seats !== null && aircraftItem.id !== confirm.aircraftId).map((aircraftItem) =>
                  <option value={aircraftItem.id} key={aircraftItem.id}>{aircraftItem.name} · {aircraftItem.seats} {adminText(locale, "seatsUnit")}</option>)}
              </select>
              <small>{adminText(locale, "secondAircraftHint")}</small>
            </label>}
            {(!item.service || item.service === "charter") && (
              <fieldset className="admin-booked-time">
                <legend>{locale === "mn" ? "Нисдэг тэргийг захиалгад хаах хугацаа" : "Time the helicopter is held"}</legend>
                <label>{locale === "mn" ? "Эхлэх" : "From"} ({item.flight_date})
                  <select value={confirm.startTime} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, startTime: event.target.value } }))}>
                    {DEPARTURE_TIMES.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                </label>
                <label>{locale === "mn" ? "Дуусах өдөр" : "Until (day)"}
                  <input type="date" min={item.flight_date} value={confirm.endDate} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, endDate: event.target.value } }))} />
                </label>
                <label>{locale === "mn" ? "Дуусах цаг" : "Until (time)"}
                  <select value={confirm.endTime} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, endTime: event.target.value } }))}>
                    {DEPARTURE_TIMES.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                </label>
                <small>{locale === "mn" ? "Энэ хугацаанд тухайн нисдэг тэргэнд өөр захиалга баталгаажуулах боломжгүй. Хүсэлтийг цуцалбал хугацаа автоматаар нээгдэнэ." : "No other booking can be confirmed on this helicopter in this time. Cancelling the request frees it automatically."}</small>
              </fieldset>
            )}
            <label>{adminText(locale, "operationalNote")}
              <textarea required minLength={10} maxLength={500} value={confirm.note} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, note: event.target.value } }))} />
            </label>
            <label className="admin-check"><input type="checkbox" checked={confirm.approved} onChange={(event) => setConfirmation((current) => ({ ...current, [item.id]: { ...confirm, approved: event.target.checked } }))} />
              {!item.service || item.service === "charter" ? adminText(locale, "clientApproved") : (locale === "mn" ? "Үйлчилгээний хүрээ, багийн боломжийг баталгаажууллаа." : "Service scope and team availability are confirmed.")}
            </label>
            <button type="button" className="btn sm" disabled={busy || ((!item.service || item.service === "charter") && (!confirm.aircraftId || (bothHelicopters && !confirm.secondAircraftId))) || !confirm.approved || confirm.note.trim().length < 10} onClick={() => void quoteAction({ action: "confirm", id: item.id, aircraftId: (!item.service || item.service === "charter") ? confirm.aircraftId : undefined, secondAircraftId: (!item.service || item.service === "charter") && bothHelicopters ? confirm.secondAircraftId : undefined, operationalApproval: true, note: confirm.note, ...((!item.service || item.service === "charter") ? { startTime: confirm.startTime, endDate: confirm.endDate, endTime: confirm.endTime } : {}) })}>{!item.service || item.service === "charter" ? adminText(locale, "confirmFlight") : (locale === "mn" ? "Үйлчилгээ баталгаажуулах" : "Confirm service")}</button>
          </div>
        )}
        {!preview && item.email && <button type="button" className="admin-link" onClick={() => setMailQuoteId(mailQuoteId === item.id ? "" : item.id)}>{locale === "mn" ? "Имэйл бичих" : "Write an email"}</button>}
        {item.status === "confirmed" && <small>{adminText(locale, "operationallyApproved")} {item.operational_approved_by ?? adminText(locale, "dispatcher")}{[item.assigned_aircraft_id, item.second_aircraft_id].filter(Boolean).map((id) => ` · ${dispatchAircraft.find((entry) => entry.id === id)?.name ?? id}`).join("")}</small>}
        {item.status === "confirmed" && <button type="button" className="admin-link danger" disabled={busy} onClick={() => { if (window.confirm(locale === "mn" ? `${item.name}-ийн баталгаажсан захиалгыг цуцлах уу? Нисдэг тэрэгний цаг автоматаар нээгдэнэ. Үйлчлүүлэгчид өөрөө мэдэгдэнэ үү.` : `Cancel ${item.name}'s confirmed booking? The helicopter time is freed automatically. Please tell the client yourself.`)) void quoteAction({ action: "close", id: item.id, note: locale === "mn" ? "Баталгаажсан захиалгыг цуцалсан." : "Confirmed booking cancelled." }); }}>{locale === "mn" ? "Захиалга цуцлах" : "Cancel booking"}</button>}
        {!["confirmed", "closed", "declined", "expired"].includes(item.status) && <button type="button" className="admin-link danger" disabled={busy} onClick={() => { if (window.confirm(locale === "mn" ? `${item.name}-ийн хүсэлтийг хаах уу? Хаасан хүсэлтийг дахин нээх боломжгүй.` : `Close ${item.name}'s request? A closed request cannot be reopened.`)) void quoteAction({ action: "close", id: item.id, note: adminText(locale, "closedBy") }); }}>{adminText(locale, "closeRequest")}</button>}
      </>
    );
  };
  async function savePhoneRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phoneDraft) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await adminRequest<{ id: string }>("/api/admin/quotes/manual", {
        method: "POST",
        body: JSON.stringify({ ...phoneDraft, pax: Number(phoneDraft.pax) }),
      });
      setPhoneDraft(null);
      setNotice(locale === "mn" ? "Хүсэлтийг бүртгэлээ." : "The request is saved.");
      setRevisionRefresh((value) => value + 1);
      setDetailId(response.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  /** The requests on screen (after search and filters) as a spreadsheet file that opens in Excel with Mongolian letters intact. */
  function exportRequests() {
    const header = ["ID", "Created", "Status", "Service", "Name", "Phone", "Email", "Organisation", "From", "To", "Date", "Time", "Return", "Passengers", "Notes"];
    const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = visibleQuotes.map((item) => [item.id, item.created_at, adminStatusText(locale, item.status), serviceName(locale, item.service ?? "charter"), item.name, item.phone, item.email, item.organization, item.origin, item.destination, item.flight_date, item.flight_time, item.round_trip ? "yes" : "no", item.passengers, item.notes]);
    const csv = "\ufeff" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `ajet-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const when = (value: string) => formatShortMoment(value, locale);
  /** A request still waiting for a step although its flight date has passed. */
  const isOverdue = (item: AdminQuote) => ["requested", "in_review", "quoted", "approved"].includes(item.status) && Boolean(item.flight_date) && item.flight_date < todayInUlaanbaatar;
  /** Request notes are saved with English labels by the public form; staff read them in their language. */
  const noteText = (notes: string) => locale === "mn"
    ? notes.replace(/^Request received\.$/, "Хүсэлт ирсэн.").replace(/^Dispatcher started review\.$/, "Диспетчер хянаж эхэлсэн.").replace(/^Entered by staff\.$/, "Ажилтан бүртгэсэн.").replace(/^Quote expired\.$/, "Саналын хугацаа дууссан.").replace(/^Closed by/, "Хаасан").replace(/^Service: /gm, "Үйлчилгээ: ").replace(/Additional services: /g, "Нэмэлт үйлчилгээ: ").replace(/^Entered by (.+?) \(phone or in person\)\.?/gm, "$1 утсаар/биечлэн бүртгэсэн.")
    : notes;

  /** One request on its own page: where it stands, everything about it, the next step, and what happened so far. */
  const requestDetail = (item: AdminQuote) => {
    const step = requestSteps.indexOf(item.status as (typeof requestSteps)[number]);
    const ended = step < 0;
    const quoteRevisions = revisions.filter((revision) => revision.quote_id === item.id);
    const timeline = [
      ...history.filter((entry) => entry.quote_id === item.id).map((entry) => ({
        key: `h${entry.id}`, at: entry.created_at, who: entry.actor, note: entry.note,
        title: entry.from_status ? `${adminStatusText(locale, entry.from_status)} → ${adminStatusText(locale, entry.to_status)}` : (locale === "mn" ? "Хүсэлт ирсэн" : "Request received"),
      })),
      ...quoteRevisions.filter((revision) => revision.sent_at).map((revision) => ({
        key: `r${revision.id}`, at: revision.sent_at!, who: "", note: revision.terms,
        title: `${locale === "mn" ? "Санал" : "Offer"} ${revision.revision} · ${formatAmount(revision.amount_minor, revision.currency, item.locale)} · ${adminStatusText(locale, revision.status)}`,
      })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    const charter = !item.service || item.service === "charter";
    return (
      <section className="admin-panel request-page">
        <button type="button" className="admin-link request-page__back" onClick={() => { setDetailId(""); setQuoteFormId(""); setMailQuoteId(""); }}>← {locale === "mn" ? "Бүх хүсэлт" : "All requests"}</button>
        <div className="request-page__head">
          <div>
            <h2>{item.name}</h2>
            <p>{item.id} · {when(item.created_at)}</p>
          </div>
          <strong className={`request-status status-${item.status}`}>{adminStatusText(locale, item.status)}</strong>
        </div>
        <ol className="request-steps" aria-label={locale === "mn" ? "Хүсэлтийн явц" : "Progress"}>
          {requestSteps.map((status, index) => (
            <li key={status} className={!ended && index < step ? "is-done" : !ended && index === step ? "is-now" : undefined} aria-current={!ended && index === step ? "step" : undefined}>{adminStatusText(locale, status)}</li>
          ))}
          {ended && <li className="is-ended">{adminStatusText(locale, item.status)}</li>}
        </ol>
        <div className="request-page__grid">
          <div className="request-page__main">
            <div className="request-card">
              <h3>{locale === "mn" ? "Дараагийн алхам" : "Next step"}</h3>
              <div className="request-card__actions">{workflowActions(item, false)}</div>
              {workflowDetails(item)}
            </div>
            <div className="request-card">
              <h3>{locale === "mn" ? "Буух цэгийн координат" : "Landing point"}</h3>
              {item.landing_lat != null && item.landing_lng != null ? (
                <p>{item.landing_label ? <>{item.landing_label} · </> : null}<strong>{item.landing_lat.toFixed(5)}, {item.landing_lng.toFixed(5)}</strong>{" "}
                  <a href={`https://www.google.com/maps/search/?api=1&query=${item.landing_lat},${item.landing_lng}`} target="_blank" rel="noreferrer">{locale === "mn" ? "Газрын зураг" : "Map"} ↗</a></p>
              ) : <p>{locale === "mn" ? "Координат холбоогүй." : "No coordinates linked."}</p>}
              {can("dispatcher") && <button type="button" className="admin-link" onClick={() => { setCoordinateId(item.id); openTab("coordinates"); }}>{locale === "mn" ? "Газрын зураг дээрээс сонгох" : "Choose on the map"}</button>}
            </div>
            <div className="request-card">
              <h3>{locale === "mn" ? "Аялал" : "Trip"}</h3>
              <dl className="request-facts">
                <div><dt>{locale === "mn" ? "Үйлчилгээ" : "Service"}</dt><dd>{serviceName(locale, item.service ?? "charter")}</dd></div>
                <div><dt>{adminText(locale, "routeAndDate")}</dt><dd>{item.origin} → {item.destination}{item.round_trip ? ` · ${adminText(locale, "return")}` : ""}</dd></div>
                <div><dt>{locale === "mn" ? "Огноо" : "Date"}</dt><dd>{item.flight_date}{item.flight_time && ` · ${item.flight_time}`}</dd></div>
                <div><dt>{charter ? (locale === "mn" ? "Зорчигч" : "Passengers") : (locale === "mn" ? "Зочин" : "Guests")}</dt><dd>{item.passengers}</dd></div>
                {item.assigned_aircraft_id && <div><dt>{adminText(locale, "assignAircraft")}</dt><dd>{[item.assigned_aircraft_id, item.second_aircraft_id].filter((id): id is string => !!id).map((id) => dispatchAircraft.find((entry) => entry.id === id)?.name ?? id).join(" + ")}</dd></div>}
              </dl>
              {item.notes && <p className="request-notes">{noteText(item.notes)}</p>}
            </div>
            <div className="request-card">
              <h3>{adminText(locale, "contact")}</h3>
              <dl className="request-facts">
                <div><dt>{locale === "mn" ? "Нэр" : "Name"}</dt><dd>{item.name}</dd></div>
                <div><dt>{locale === "mn" ? "Утас" : "Phone"}</dt><dd><a href={`tel:${item.phone}`}>{item.phone}</a></dd></div>
                {item.email && <div><dt>{locale === "mn" ? "Имэйл" : "Email"}</dt><dd><a href={`mailto:${item.email}`}>{item.email}</a></dd></div>}
                {item.organization && <div><dt>{locale === "mn" ? "Байгууллага" : "Organisation"}</dt><dd>{item.organization}</dd></div>}
                <div><dt>{locale === "mn" ? "Хэл" : "Language"}</dt><dd>{item.locale === "en" ? "English" : "Монгол"}</dd></div>
              </dl>
            </div>
            <div className="request-card"><RequestWorkspace id={item.id} locale={locale} preview={preview} email={email} /></div>
          </div>
          <aside className="request-card request-timeline">
            <h3>{locale === "mn" ? "Түүх" : "Timeline"}</h3>
            {timeline.length === 0 ? <p className="admin-empty">{locale === "mn" ? "Одоогоор түүх алга." : "Nothing has happened yet."}</p> : (
              <ol>{timeline.map((entry) => (
                <li key={entry.key}>
                  <strong>{entry.title}</strong>
                  <small>{when(entry.at)}{entry.who && ` · ${entry.who}`}</small>
                  {entry.note && <p>{noteText(entry.note)}</p>}
                </li>
              ))}</ol>
            )}
          </aside>
        </div>
      </section>
    );
  };

  const workflowDetails = (item: AdminQuote) => {
    const quoteRevisions = revisions.filter((revision) => revision.quote_id === item.id);
    const quoteHistory = history.filter((entry) => entry.quote_id === item.id);
    return (
      <>
        {mailQuoteId === item.id && <EmailComposer kind="quote" id={item.id} locale={locale} startOpen onClose={() => setMailQuoteId("")} />}
        {quoteFormId === item.id && (
          <form className="admin-form admin-workflow-form" onSubmit={(event) => void issueQuote(event, item.id)}>
            <h3>{adminText(locale, "quoteFor")}</h3>
            <p className="quote-trip" aria-label={locale === "mn" ? "Аялал" : "Trip"}>
              <strong>{item.origin} → {item.destination}</strong>
              <span>{formatShortDay(item.flight_date, locale)}{item.flight_time && ` · ${item.flight_time}`}{item.round_trip ? ` · ${adminText(locale, "return")}` : ""}</span>
              <span>{item.passengers} {(!item.service || item.service === "charter") ? (locale === "mn" ? "зорчигч" : "passengers") : (locale === "mn" ? "зочин" : "guests")} · {serviceName(locale, item.service ?? "charter")}</span>
              {item.notes && <span>{noteText(item.notes)}</span>}
            </p>
            {!emailReady && <p className="admin-alert error" role="alert">{locale === "mn" ? "И-мэйл үйлчилгээ тохируулаагүй тул санал илгээгдэхгүй. Эзэмшигч \"Тохиргоо → Холболтууд\"-аас тохируулна." : "Email is not set up, so the offer cannot be sent. An owner can set it up in Settings → Connections."}</p>}
            <p>{adminText(locale, "quoteDeliveryHelp")}</p>
            {matchingPrice(item) && <p className="price-suggestion">
              {adminText(locale, "quoteSuggestion")
                .replace("{label}", locale === "mn" ? matchingPrice(item)!.label_mn : matchingPrice(item)!.label_en)
                .replace("{amount}", formatAmount(matchingPrice(item)!.amount_minor, matchingPrice(item)!.currency, item.locale))}
            </p>}
            <div className="admin-two">
              <label>{adminText(locale, "amount")}<input required inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={quoteAmount} onChange={(event) => setQuoteAmount(event.target.value)} /></label>
              <label>{adminText(locale, "currencyCode")}<select required value={quoteCurrency} onChange={(event) => setQuoteCurrency(event.target.value)}>
                <option value="">—</option>
                {[...new Set(["MNT", "USD", "EUR", ...(quoteCurrency ? [quoteCurrency] : [])])].map((code) => <option key={code} value={code}>{code}</option>)}
              </select></label>
              <div className="quote-expiry">
                <label>{adminText(locale, "expires")}<input required type="datetime-local" value={quoteExpiry} onChange={(event) => setQuoteExpiry(event.target.value)} /></label>
                <div className="quote-expiry__presets" role="group" aria-label={locale === "mn" ? "Хүчинтэй хугацаа" : "Valid for"}>
                  {[3, 7, 14].map((days) => <button type="button" key={days} className="admin-chip" onClick={() => setQuoteExpiry(expiryIn(days))}>+{days} {locale === "mn" ? "хоног" : "days"}</button>)}
                </div>
              </div>
              <label>{adminText(locale, "terms")}<textarea required minLength={4} maxLength={3000} rows={3} value={quoteTerms} onChange={(event) => setQuoteTerms(event.target.value)} /></label>
            </div>
            {quoteReview && (
              <div className="quote-review" role="region" aria-label={locale === "mn" ? "Илгээхийн өмнө шалгах" : "Check before sending"}>
                <h4>{locale === "mn" ? "Үйлчлүүлэгч ийм санал авна" : "The client will receive"}</h4>
                <dl className="request-facts">
                  <div><dt>{locale === "mn" ? "Хэнд" : "To"}</dt><dd>{item.name} · {item.email}</dd></div>
                  <div><dt>{adminText(locale, "amount")}</dt><dd>{quoteAmount && quoteCurrency ? `${quoteAmount} ${quoteCurrency}` : "—"}</dd></div>
                  <div><dt>{adminText(locale, "expires")}</dt><dd>{quoteExpiry ? formatShortMoment(new Date(quoteExpiry), locale) : "—"}</dd></div>
                  <div><dt>{adminText(locale, "terms")}</dt><dd>{quoteTerms}</dd></div>
                </dl>
                <p>{locale === "mn" ? "Илгээсний дараа үйлчлүүлэгч и-мэйлээр зөвшөөрөх эсвэл татгалзах холбоос авна. Өөрчлөх бол шинэ хувилбар илгээнэ." : "Once sent, the client gets an email link to approve or decline. To change it, send a new revision."}</p>
              </div>
            )}
            <div className="admin-form-actions admin-save-bar">
              <button className="btn" type="submit" disabled={busy || !item.email || !emailReady}>{busy ? adminText(locale, "sending") : quoteReview ? adminText(locale, "sendQuote") : (locale === "mn" ? "Шалгах →" : "Review →")}</button>
              {quoteReview && <button type="button" className="admin-link" onClick={() => setQuoteReview(false)}>{locale === "mn" ? "Засах" : "Edit"}</button>}
              <button type="button" className="admin-link" onClick={() => { setQuoteFormId(""); setQuoteReview(false); }}>{adminText(locale, "cancel")}</button>
            </div>
            {!item.email && <p className="admin-alert error">{adminText(locale, "clientEmailRequired")}</p>}
          </form>
        )}
        {quoteRevisions.length > 0 && <details className="admin-workflow-details">
          <summary>{adminText(locale, "quoteRevisions")} ({quoteRevisions.length})</summary>
          <ol>{quoteRevisions.map((revision) => <li key={revision.id}>
            <strong>Revision {revision.revision} · {formatAmount(revision.amount_minor, revision.currency, item.locale)}</strong>
            <span>{adminStatusText(locale, revision.status)} · {adminText(locale, "expires")} {revision.expires_at}</span>
            <p>{revision.terms}</p>
          </li>)}</ol>
        </details>}
        {quoteHistory.length > 0 && <details className="admin-workflow-details">
          <summary>{adminText(locale, "statusHistory")} ({quoteHistory.length})</summary>
          <ol>{quoteHistory.map((entry) => <li key={entry.id}>
            <strong>{adminStatusText(locale, entry.from_status ?? "received")} → {adminStatusText(locale, entry.to_status)}</strong>
            <span>{entry.actor} · {entry.created_at}</span>
            {entry.note && <p>{noteText(entry.note)}</p>}
          </li>)}</ol>
        </details>}
      </>
    );
  };

  const visibleFields = cmsFields.filter((field) => matchesQuery([field.key, cmsFieldText(locale, field), cmsSectionText(locale, field.group), field.defaults.mn, field.defaults.en, copy.mn[field.key] ?? "", copy.en[field.key] ?? ""].join(" ")));
  const visibleUiFields = tab === "content" ? uiTextFields.filter((field) => matchesQuery([field.key, uiTextSection(locale, field.source), field.defaults.mn, field.defaults.en, copy.mn[field.key] ?? "", copy.en[field.key] ?? ""].join(" "))) : [];
  // A dictionary string has no name of its own: its legend is the built-in wording, in the admin's language.
  const uiLegend = (defaults: Record<TextLocale, string>) => { const text = defaults[locale] || defaults[locale === "mn" ? "en" : "mn"]; return text.length > 80 ? `${text.slice(0, 80)}…` : text; };
  // One editable text in both languages: saved wording, the built-in default under it, reset and history.
  const copyPair = (key: string, legend: string, defaults: Record<TextLocale, string>, multiline: boolean, input?: string, languages: readonly TextLocale[] = ["mn", "en"]) => <fieldset className="cms-field-pair" key={key}>
    <legend>{legend}</legend>
    {languages.map((language) => {
      const value = copy[language][key];
      const saved = savedCopy[language][key];
      const original = defaults[language];
      const update = (next: string) => setCopy((current) => ({ ...current, [language]: { ...current[language], [key]: next } }));
      return <label key={language}>{adminText(locale, language === "mn" ? "mongolian" : "english")}{saved ? ` · ${adminText(locale, "contentCustom")}` : ""}
      {multiline
        ? <textarea rows={3} lang={language} value={value ?? ""} placeholder={original} onChange={(event) => update(event.target.value)} />
        : <input type={input ?? "text"} lang={language} value={value ?? ""} placeholder={original} onChange={(event) => update(event.target.value)} />}
      <small>{original ? <>{adminText(locale, "contentDefault")}: <span lang={language}>{original}</span></> : adminText(locale, "contentEmptyDefault")}</small>
      {saved && !value?.trim() && <small role="status">{adminText(locale, "contentResetPending")}</small>}
      <button type="button" className="admin-link cms-reset" disabled={!value && !saved} onClick={() => setCopy((current) => ({ ...current, [language]: { ...current[language], [key]: null } }))}>{adminText(locale, "contentReset")}</button>
    </label>;
    })}
    {languages.map((language) => <AdminHistory key={language} entityType="copy" entityId={`${language}:${key}`} locale={locale} onRestored={() => setRevisionRefresh((value) => value + 1)} />)}
  </fieldset>;
  const tabDescriptions: Record<Tab, string> = locale === "mn" ? {
    today: "Өнөөдөр танаас юу хүлээж байгааг эндээс хараарай.", templates: "Ажилтнуудын илгээдэг имэйлийн бэлэн загварыг Монгол, Англи хэлээр засах.", profile: "Таны нэр, утас, хэл. Имэйл дээр таны нэр гарын үсэг болно.",
    settings: "Компанийн мэдээлэл, холболтууд, илгээсэн мессеж, өөрчлөлтийн бүртгэл.",
    calendar: "Сар бүрийн нислэг: баталгаажсан болон зохион байгуулагдаж буй.",
    schedule: "Нисдэг тэрэг бүрийн захиалга, хаалт, засвар үйлчилгээ. Давхар захиалга үүсэхгүй.",
    coordinates: "Газрын зураг дээр координат хайж, хүсэлттэй холбоно.",
    reports: "Хүсэлт, нислэг, чиглэл, үнийн саналын сар бүрийн тоо баримт.",
    website: "Хуудсыг шууд засах, хэсгүүдийн дарааллыг өөрчлөх, нуух.",
    media: "Байршуулсан бүх зураг, бичлэг, хаана ашиглагдаж буй.",
    seo: "Хуудас бүрийн Google-д харагдах гарчиг, тайлбар.",
    banner: "Бүх хуудсанд гарах богино зарлал.",
    blog: "Нийтлэл бичиж, нүүр хуудсанд карт хэлбэрээр нийтлэх.",
    services: "Үйлчилгээний карт, хуудас бүрийн текст, зураг, дараалал.",
    shop: "Merch дэлгүүрийн бараа: зураг, үнэ, үлдэгдэл, сонголт.",
    inbox: "Merch дэлгүүрийн захиалга, хамтран ажиллах санал: хэн, юу хүссэн, хаана явж байгаа.",
    quotes: "Нислэгийн хүсэлт, үнийн санал, баталгаажуулалт.", content: "Вэбсайтын Монгол, Англи текстийг нэг дор засах.",
    photos: "Вэбсайтын зураг болон харагдах хэсгийг удирдах.", prices: "Дотоод үнийн мэдээлэл. Нийтийн вэбсайтад үнэ харуулахгүй.", aircraft: "Нисдэг тэрэгний мэдээлэл, зураг, нийтлэлт.", destinations: "Чиглэл, зураг, байршлын мэдээлэл.",
    routes: "Төлөвлөгч, нисэх буудлын шуурхай нислэг, аяллын газрууд, маршрут, багцын үнэ.",
    customers: "Үйлчлүүлэгчийн мэдээлэл, хэдэн удаа нисэн, тэмдэглэл.",
    hr: "Ажлын зар, ажил горилогчдын хүсэлт, ажилтны бүртгэл.",
    flights: "Баталгаажсан нислэгийг дуусгаж, нийт статистикийг шинэчлэх.",
    users: "Админд нэвтрэх хүмүүс, тэдний эрх.",
    notifications: "Шинэ хүсэлт, хариуны мэдэгдлийг хэн, ямар сувгаар авахыг тохируулах.",
  } : {
    today: "See what is waiting for you today.", templates: "Edit the ready-made emails staff send, in Mongolian and English.", profile: "Your name, phone and language. Your name signs the emails you send.",
    settings: "Company details, integrations, sent messages and the audit log.",
    calendar: "Each month's flights: confirmed ones and the ones still being arranged.",
    schedule: "Each helicopter's bookings, blocks and maintenance. No double bookings.",
    coordinates: "Find coordinates on the map and link them to a request.",
    reports: "Monthly figures for requests, flights, routes and offers.",
    website: "Edit pages directly, and arrange or hide sections.",
    media: "Every uploaded photo and video, and where each is used.",
    seo: "The title and description each page shows on Google.",
    banner: "A short announcement on every page.",
    blog: "Write posts and publish them as cards on the home page.",
    services: "The service cards and each service page: text, photos, order.",
    shop: "The Merch shop's products: photo, price, stock, options.",
    inbox: "Merch shop orders and Work With Us enquiries: who asked for what, and where each one stands.",
    quotes: "Every journey starts here. Review requests and manage proposals.", content: "Your website, in your words. Edit Mongolian and English together.",
    photos: "Curate the imagery that tells your story.", prices: "Internal price references. Public catalogue pricing is currently withheld.", aircraft: "Aircraft details, photography and publication controls.", destinations: "The places you fly. Manage imagery and destination details.",
    routes: "Planner places, airport express sites, routes, and the tours' stops and price.",
    customers: "Who has flown with you, how many times, and your notes about them.",
    hr: "Job postings, applications and staff records.",
    flights: "Complete confirmed flights and maintain the historical statistics baseline.",
    users: "Who can use the admin, and with which role.",
    notifications: "Who is told about new requests and answers, and by SMS or email.",
  };
  return (
    <div className={`admin-shell admin-workspace${menuOpen ? " is-menu-open" : ""}`}>
      <title>{`${adminText(locale, tab)} · ${locale === "mn" ? "Удирдлага" : "Admin"} | Ajet`}</title>
      <a className="admin-skip" href="#admin-main">{locale === "mn" ? "Үндсэн хэсэг рүү алгасах" : "Skip to content"}</a>
      <header className="admin-top">
        <button type="button" className="admin-menu-toggle" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen((open) => !open)}>
          <AdminIcon name={menuOpen ? "close" : "menu"} /><span>{locale === "mn" ? "Цэс" : "Menu"}</span>
        </button>
        <Link className="brand" href={`/${locale}`}><img src="/img/brand/ajet-logo.svg" width="125" height="38" alt="A-JET Aviation" /><span className="dashboard-brand-label">{adminText(locale, "admin")}</span></Link>
        <div className="admin-user">
          {!preview && <AdminTopTools locale={locale} screens={tabs.map((item) => ({ id: item.id, label: adminText(locale, item.label) }))} onOpen={(target) => { openTab(target.tab as Tab); if (target.requestId) setDetailId(target.requestId); }} />}
          <label className="admin-language"><span className="sr-only">{adminText(locale, "language")}</span><select aria-label={adminText(locale, "language")} value={locale} onChange={(event) => setLocale(event.target.value as TextLocale)}><option value="mn">МН</option><option value="en">EN</option></select></label>
          {!preview && (can("content_editor") || can("dispatcher")) && (
            <a className="admin-edit-cta" href={`/api/edit-mode?to=/${locale}`}>
              {locale === "mn" ? "Сайтыг шууд засах" : "Edit the site"}
            </a>
          )}
          <details className="admin-account" ref={accountRef}>
            <summary aria-label={locale === "mn" ? `Бүртгэл: ${email}` : `Account: ${email}`}>{(email.trim()[0] ?? "?").toUpperCase()}</summary>
            <div className="admin-account__menu">
              <p className="admin-account__who"><strong>{email}</strong><small>{[role, ...extraRoles].map((value) => adminText(locale, value)).join(" + ")}</small></p>
              {!preview && (can("content_editor") || can("dispatcher")) && <a className="admin-account__edit" href={`/api/edit-mode?to=/${locale}`}>{locale === "mn" ? "Сайтыг шууд засах" : "Edit the site"}</a>}
              {role === "owner" && <Link href="/admin/careers">{locale === "mn" ? "Хүний нөөц" : "Recruitment"}</Link>}
              <a href={`/${locale}`} target="_blank" rel="noreferrer">{adminText(locale, "viewHome")} ↗</a>
              <a href={logoutUrl}>{adminText(locale, "logout")}</a>
            </div>
          </details>
        </div>
      </header>
      <aside className="admin-side" id="admin-menu">
        <nav aria-label={adminText(locale, "admin")}>
          {tabSections.map((section) => {
            const sectionTabs = tabs.filter((item) => section.tabs.includes(item.id));
            if (sectionTabs.length === 0) return null;
            const holdsOpenScreen = sectionTabs.some((item) => item.id === tab);
            const open = holdsOpenScreen || !closedGroups.includes(section.id);
            // A group with one screen needs no heading of its own.
            if (sectionTabs.length === 1) {
              const item = sectionTabs[0];
              return (
                <div className="admin-nav-section admin-nav-section--single" key={section.id}>
                  <button type="button" className="admin-nav-item" aria-current={tab === item.id ? "page" : undefined} onClick={() => openTab(item.id)}><AdminIcon name={item.id} />{adminText(locale, item.label)}</button>
                </div>
              );
            }
            return (
              <div className="admin-nav-section" key={section.id}>
                <button type="button" className="admin-nav-group" aria-expanded={open} aria-controls={`admin-nav-${section.id}`} disabled={holdsOpenScreen} onClick={() => toggleGroup(section.id)}>
                  {section.label[locale]}<AdminIcon name="chevron" size={16} />
                </button>
                <div id={`admin-nav-${section.id}`} className="admin-nav-items" hidden={!open}>
                  {sectionTabs.map((item) => <button type="button" className="admin-nav-item" key={item.id} aria-current={tab === item.id ? "page" : undefined} onClick={() => openTab(item.id)}><AdminIcon name={item.id} />{adminText(locale, item.label)}</button>)}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="admin-side-bottom"><span className="live-dot" />{[role, ...extraRoles].map((value) => adminText(locale, value)).join(" + ")}<p>AJET · {locale === "mn" ? "Удирдлагын систем" : "Website & operations"}</p><a href={`/${locale}`} target="_blank" rel="noreferrer">{adminText(locale, "viewHome")} ↗</a></div>
      </aside>
      {menuOpen && <button type="button" className="admin-menu-scrim" aria-label={locale === "mn" ? "Цэс хаах" : "Close menu"} onClick={() => setMenuOpen(false)} />}
      <main className="admin-main" id="admin-main">
        <div className="admin-heading">
          <div>{tabSections.find((section) => section.tabs.includes(tab) && section.tabs.length > 1) && <p className="admin-eyebrow">{tabSections.find((section) => section.tabs.includes(tab))?.label[locale]}</p>}<h1 ref={headingRef} tabIndex={-1}>{adminText(locale, tab)}</h1><p>{tabDescriptions[tab]}</p>{!preview && <HelpTips screen={tab} locale={locale} />}</div>
        </div>
        {devSignIn && <p className="admin-preview-banner" role="note">{locale === "mn" ? `ХӨГЖҮҮЛЭЛТИЙН НЭВТРЭЛТ · ${email} (${role}). Зөвхөн next dev дээр ажиллана, Cloudflare Access алгасагдсан. Өөрчлөлт локал өгөгдөлд хадгалагдана.` : `DEVELOPMENT SIGN-IN · ${email} (${role}). next dev only; Cloudflare Access is bypassed. Changes are saved to your local data.`}</p>}
        {demo && <p className="admin-preview-banner" role="note">{locale === "mn" ? "ДЕМО · Туршилтын өгөгдөл. Чөлөөтэй туршина уу: имэйл, SMS илгээгдэхгүй." : "DEMO · Test data. Try anything: no email or SMS is sent."}</p>}
        {preview && <p className="admin-preview-banner">{locale === "mn" ? "ЗАГВАРЫН УРЬДЧИЛСАН ХАРАХ · Жишээ өгөгдөл. Өөрчлөлт хадгалагдахгүй." : "DESIGN PREVIEW · Illustrative data. Changes are disabled; no live records are connected."}</p>}
        {searchable && <div className="admin-toolbar">
          <label className="admin-search"><span aria-hidden="true">⌕</span><span className="sr-only">{locale === "mn" ? "Хайх" : "Search"}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "mn" ? "Энэ хэсэгт хайх…" : "Search this section…"} /></label>
          <button type="button" className="admin-refresh" disabled={loading || busy || hasUnsavedCopy} onClick={() => setRevisionRefresh((value) => value + 1)}>↻ {locale === "mn" ? "Шинэчлэх" : "Refresh"}</button>
        </div>}
        {error && <p className="admin-alert error" role="alert">{error}</p>}
        {notice && <p className="admin-alert success" role="status">{notice} <a href={viewPath} target="_blank" rel="noreferrer">{adminText(locale, "view")} ↗</a></p>}
        {loading ? <div className="admin-empty">{adminText(locale, "loading")}</div> : <>
          {tab === "content" && (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div><h2>{adminText(locale, "content")}</h2><p>{adminText(locale, "contentIntro")}</p></div>
              </div>
              <form className="admin-form" onSubmit={saveContent}>
                {[...new Set(visibleFields.map((field) => field.group))].map((group, groupIndex) => <details className="admin-copy-group" key={group} open={query.length > 0 || groupIndex === 0}>
                  <summary>{cmsSectionText(locale, group)}<span>{visibleFields.filter((field) => field.group === group).length}</span></summary>
                  <div className="cms-field-list"><small>{cmsSectionHelp(locale, group)}</small>{visibleFields.filter((field) => field.group === group).map((field) =>
                    copyPair(field.key, cmsFieldText(locale, field), field.defaults, !!field.multiline, "input" in field ? field.input : undefined))}</div>
                </details>)}
                {visibleUiFields.length > 0 && <div className="admin-panel-heading"><div><h2>{adminText(locale, "contentAllOther")}</h2><p>{adminText(locale, "contentAllOtherIntro")}</p></div></div>}
                {[...new Set(visibleUiFields.map((field) => field.source))].map((source) => {
                  const fields = visibleUiFields.filter((field) => field.source === source);
                  const shown = query.length > 0 || openUiGroups.includes(source);
                  return <details className="admin-copy-group" key={`ui-${source}`} open={shown}
                    onToggle={(event) => { const open = event.currentTarget.open; setOpenUiGroups((list) => open ? [...new Set([...list, source])] : list.filter((item) => item !== source)); }}>
                    <summary>{uiTextSection(locale, source)}<span>{fields.length}</span></summary>
                    {shown && <div className="cms-field-list">{fields.map((field) => copyPair(field.key, uiLegend(field.defaults), field.defaults, field.multiline, undefined, field.languages))}</div>}
                  </details>;
                })}
                <div className="admin-save-bar">
                  {hasUnsavedCopy && <span role="status">{adminText(locale, "contentUnsaved")}</span>}
                  <button className="btn admin-submit" type="submit" disabled={busy || !hasUnsavedCopy}>{busy ? adminText(locale, "saving") : adminText(locale, "save")}</button>
                </div>
              </form>
            </section>
          )}
          {tab === "photos" && (
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>{adminText(locale, "photos")}</h2><p>{adminText(locale, "photoIntro")}</p></div></div>
              {locale === "mn" && <p className="admin-review-note">{adminText(locale, "languageReview")}</p>}
              <div className="photo-slot-grid">{orderedPhotos.filter((item) => matchesQuery(photoLabel(item.key))).map((item) => (
                <button className="photo-slot-card" type="button" key={item.key} onClick={() => setPhotoForm(item)}>
                  <span className="photo-slot-thumb"><img src={mediaUrl(slotStill(item))} alt={item.alt[locale]} style={{ objectPosition: `${item.focalX}% ${item.focalY}%` }} /></span>
                  <strong>{photoLabel(item.key)}</strong>
                  <span>{adminText(locale, "aspectLandscape")}</span>
                </button>
              ))}</div>
              {photoForm && <form className="admin-form admin-editor photo-editor" onSubmit={savePhoto}>
                <h3>{photoLabel(photoForm.key)}</h3>
                <AdminHistory entityType="photo" entityId={photoForm.key} locale={locale} onRestored={() => setRevisionRefresh((value) => value + 1)} />
                <ImagePicker
                  locale={locale}
                  imageKey={photoForm.imageKey}
                  posterKey={photoForm.posterKey}
                  focalX={photoForm.focalX}
                  focalY={photoForm.focalY}
                  altMn={photoForm.alt.mn}
                  altEn={photoForm.alt.en}
                  allowVideo
                  wide
                  aspectRatio={4 / 3}
                  onChange={updatePhoto}
                />
                <p className="image-picker-help">{adminText(locale, "aspectPortrait")}</p>
                <div className="admin-two">
                  <label>{adminText(locale, "creditText")}<input maxLength={200} value={photoForm.creditText} onChange={(event) => setPhotoForm({ ...photoForm, creditText: event.target.value })} /></label>
                  <label>{adminText(locale, "creditUrl")}<input type="url" pattern="https://.*" maxLength={500} value={photoForm.creditUrl} onChange={(event) => setPhotoForm({ ...photoForm, creditUrl: event.target.value })} /></label>
                </div>
                <p className="image-picker-help">{adminText(locale, "creditHelp")}</p>
                {photoForm.previousRevisionId && <button type="button" className="admin-link" disabled={busy} onClick={() => void restorePreviousPhoto(photoForm)}>{adminText(locale, "restorePrevious")}</button>}
                <div className="admin-form-actions admin-save-bar"><button type="submit" className="btn" disabled={busy}>{busy ? adminText(locale, "saving") : adminText(locale, "save")}</button><button type="button" className="admin-link" onClick={() => setPhotoForm(null)}>{adminText(locale, "cancel")}</button></div>
              </form>}
            </section>
          )}
          {tab === "prices" && (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div><h2>{adminText(locale, "prices")}</h2><p>{adminText(locale, "priceIntro")}</p></div>
                <button className="btn sm" type="button" onClick={() => setPriceForm(createPriceDraft())}>{adminText(locale, "addPrice")}</button>
              </div>
              {prices.length === 0 && <p className="admin-empty">{adminText(locale, "noPrices")}</p>}
              <div className="admin-card-list">{prices.map((item, index) => ({ item, index })).filter(({ item }) => matchesQuery(`${item.labelMn} ${item.labelEn}`)).map(({ item, index }) => <article className="admin-item" key={item.id}>
                <div>
                  <span className={`admin-state${item.isPublished ? " published" : ""}`}>{adminText(locale, item.isPublished ? "published" : "hidden")}</span>
                  <h3>{locale === "mn" ? item.labelMn : item.labelEn}</h3>
                  <p>{formatAmount(item.amountMinor, item.currency, locale)} · {adminText(locale, item.unit)}</p>
                </div>
                <div className="admin-item-actions">
                  <button type="button" className="admin-link" aria-label={adminText(locale, "moveUp")} disabled={busy || index === 0} onClick={() => void movePrice(item, -1)}>↑</button>
                  <button type="button" className="admin-link" aria-label={adminText(locale, "moveDown")} disabled={busy || index === prices.length - 1} onClick={() => void movePrice(item, 1)}>↓</button>
                  <button type="button" className="admin-link" onClick={() => setPriceForm(createPriceDraft(item))}>{adminText(locale, "edit")}</button>
                  <AdminHistory entityType="price" entityId={item.id} locale={locale} onRestored={() => setRevisionRefresh((value) => value + 1)} />
                </div>
              </article>)}</div>
              {priceForm && <form className="admin-form admin-editor" onSubmit={savePrice}>
                <h3>{adminText(locale, priceForm.id ? "editPrice" : "newPrice")}</h3>
                <div className="admin-two">
                  <label>{adminText(locale, "labelMn")}<input required maxLength={120} value={priceForm.labelMn} onChange={(event) => setPriceForm({ ...priceForm, labelMn: event.target.value })} /></label>
                  <label>{adminText(locale, "labelEn")}<input required maxLength={120} value={priceForm.labelEn} onChange={(event) => setPriceForm({ ...priceForm, labelEn: event.target.value })} /></label>
                  <label>{adminText(locale, "noteMn")}<textarea maxLength={500} rows={2} value={priceForm.noteMn} onChange={(event) => setPriceForm({ ...priceForm, noteMn: event.target.value })} /></label>
                  <label>{adminText(locale, "noteEn")}<textarea maxLength={500} rows={2} value={priceForm.noteEn} onChange={(event) => setPriceForm({ ...priceForm, noteEn: event.target.value })} /></label>
                </div>
                <label>{adminText(locale, "priceType")}
                  <select value={priceForm.kind} onChange={(event) => setPriceForm({ ...priceForm, kind: event.target.value as AdminPrice["kind"] })}>
                    <option value="route">{adminText(locale, "route")}</option><option value="hourly">{adminText(locale, "hourly")}</option>
                    <option value="membership">{adminText(locale, "membershipKind")}</option><option value="other">{adminText(locale, "other")}</option>
                  </select>
                </label>
                <label>{adminText(locale, "linkDestination")}
                  <select value={priceForm.destinationId ?? ""} onChange={(event) => setPriceForm({ ...priceForm, destinationId: event.target.value || null })}>
                    <option value="">{adminText(locale, "notLinked")}</option>
                    {priceDestinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.nameMn} · {destination.nameEn}</option>)}
                  </select>
                </label>
                <div className="admin-two">
                  <label>{adminText(locale, "amount")}<input required inputMode="decimal" pattern="[0-9]+([.][0-9]{1,4})?" value={priceForm.amount} onChange={(event) => setPriceForm({ ...priceForm, amount: event.target.value })} /></label>
                  <label>{adminText(locale, "currency")}<input required maxLength={3} pattern="[A-Za-z]{3}" value={priceForm.currency} onChange={(event) => setPriceForm({ ...priceForm, currency: event.target.value.toUpperCase() })} /></label>
                  <label>{adminText(locale, "unit")}<select value={priceForm.unit} onChange={(event) => setPriceForm({ ...priceForm, unit: event.target.value as AdminPrice["unit"] })}>
                    <option value="per_flight">{adminText(locale, "per_flight")}</option><option value="per_hour">{adminText(locale, "per_hour")}</option><option value="per_package">{adminText(locale, "per_package")}</option>
                  </select></label>
                </div>
                <label className="admin-check"><input type="checkbox" checked={priceForm.isPublished} onChange={(event) => setPriceForm({ ...priceForm, isPublished: event.target.checked })} />{adminText(locale, "showPrice")}</label>
                <div className="admin-form-actions admin-save-bar"><button type="submit" className="btn" disabled={busy}>{busy ? adminText(locale, "saving") : adminText(locale, "save")}</button><button type="button" className="admin-link" onClick={() => setPriceForm(null)}>{adminText(locale, "cancel")}</button></div>
              </form>}
            </section>
          )}
          {tab === "aircraft" && (
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>{adminText(locale, "aircraft")}</h2><p>{adminText(locale, "manageFleet")}</p></div>
                <button className="btn sm" type="button" onClick={() => setAircraftForm(blankAircraft(aircraft.length))}>{adminText(locale, "addAircraft")}</button>
              </div>
              <div className="admin-card-list">{aircraft.filter((item) => matchesQuery(item.name)).map((item) => <article className="admin-item" key={item.id}>
                <div><span className={`admin-state${item.isPublished ? " published" : ""}`}>{adminText(locale, item.isPublished ? "published" : "hidden")}</span> <span className={`admin-state${item.specificationsVerified ? " published" : ""}`}>{item.specificationsVerified ? adminText(locale, "checkedSpecifications") : adminText(locale, "specificationsPending")}</span><h3>{item.name}</h3><p>{item.seats ? `${item.seats} ${adminText(locale, "aircraftSeats")}` : adminText(locale, "noSeating")}</p><small>{adminText(locale, "specificationsHelp")}</small></div>
                <div className="admin-item-actions"><button type="button" className="admin-link" onClick={() => setAircraftForm(item)}>{adminText(locale, "edit")}</button><button type="button" className="admin-link danger" disabled={busy} onClick={() => void deleteItem("aircraft", item.id, item.name)}>{adminText(locale, "hide")}</button>{role === "owner" && <button type="button" className="admin-link danger" disabled={busy} onClick={() => void deleteItem("aircraft", item.id, item.name, true)}>{adminText(locale, "permanentDelete")}</button>}<AdminHistory entityType="aircraft" entityId={item.id} locale={locale} onRestored={() => setRevisionRefresh((value) => value + 1)} /></div>
              </article>)}</div>
              {aircraftForm && <form className="admin-form admin-editor" onSubmit={saveAircraft}>
                <h3>{adminText(locale, aircraftForm.id ? "editAircraft" : "newAircraft")}</h3>
                <label>{adminText(locale, "name")}<input required minLength={2} maxLength={100} value={aircraftForm.name} onChange={(e) => setAircraftForm({ ...aircraftForm, name: e.target.value })} /></label>
                <div className="admin-two">
                  <label>{adminText(locale, "description")} · {adminText(locale, "mongolian")}<textarea rows={3} value={aircraftForm.descriptionMn} onChange={(e) => setAircraftForm({ ...aircraftForm, descriptionMn: e.target.value })} /></label>
                  <label>{adminText(locale, "description")} · {adminText(locale, "english")}<textarea rows={3} value={aircraftForm.descriptionEn} onChange={(e) => setAircraftForm({ ...aircraftForm, descriptionEn: e.target.value })} /></label>
                </div>
                <div className="admin-four">
                  {([
                    ["seats", "seats"], ["rangeKm", "range"], ["cruiseKmh", "cruise"], ["payloadKg", "payload"],
                  ] as const).map(([key, label]) => <label key={key}>{adminText(locale, label)}<input type="number" min="1" value={aircraftForm[key] ?? ""} onChange={(e) => setAircraftForm({ ...aircraftForm, [key]: numberValue(e.target.value) })} /></label>)}
                </div>
                <label className="concierge-full">{adminText(locale, "specificationSource")}
                  <input type="url" maxLength={500} value={aircraftForm.specificationSource} onChange={(e) => setAircraftForm({ ...aircraftForm, specificationSource: e.target.value })} />
                </label>
                <p className="admin-help">{adminText(locale, "specificationsHelp")}</p>
                <label className="admin-check"><input type="checkbox" checked={aircraftForm.specificationsVerified} onChange={(e) => setAircraftForm({ ...aircraftForm, specificationsVerified: e.target.checked })} /> {adminText(locale, "checkedSpecifications")}</label>
                <label>{adminText(locale, "displayOrder")}<input type="number" min="0" max="10000" value={aircraftForm.orderIndex} onChange={(e) => setAircraftForm({ ...aircraftForm, orderIndex: Number(e.target.value) })} /></label>
                <label className="concierge-full">{adminText(locale, "aircraftPhoto")}
                  <ImagePicker locale={locale} imageKey={aircraftForm.imageKey} focalX={aircraftForm.focalX} focalY={aircraftForm.focalY} altMn={aircraftForm.altMn || aircraftForm.name} altEn={aircraftForm.altEn || aircraftForm.name} aspectRatio={4 / 3}
                    onChange={(value) => setAircraftForm({ ...aircraftForm, imageKey: value.imageKey, focalX: value.focalX, focalY: value.focalY, altMn: value.altMn, altEn: value.altEn })} />
                </label>
                <label className="admin-check"><input type="checkbox" checked={aircraftForm.isPublished} onChange={(e) => setAircraftForm({ ...aircraftForm, isPublished: e.target.checked })} /> {adminText(locale, "publishedOnSite")}</label>
                <div className="admin-form-actions admin-save-bar"><button type="submit" className="btn" disabled={busy}>{busy ? adminText(locale, "saving") : adminText(locale, "save")}</button><button type="button" className="admin-link" onClick={() => setAircraftForm(null)}>{adminText(locale, "cancel")}</button></div>
              </form>}
            </section>
          )}
          {tab === "destinations" && (
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>{adminText(locale, "destinations")}</h2><p>{adminText(locale, "manageDestinations")}</p></div>
                <button className="btn sm" type="button" onClick={() => setDestinationForm(blankDestination(destinations.length))}>{adminText(locale, "addDestination")}</button>
              </div>
              <div className="admin-card-list">{destinations.filter((item) => matchesQuery(`${item.nameMn} ${item.nameEn}`)).map((item) => <article className="admin-item" key={item.id}>
                <div><span className={`admin-state${item.isPublished ? " published" : ""}`}>{adminText(locale, item.isPublished ? "published" : "hidden")}</span> <span className={`admin-state${item.coordinatesVerified ? " published" : ""}`}>{adminText(locale, item.coordinatesVerified ? "checkedCoordinates" : "coordinatesPending")}</span><h3>{item.nameMn} <small>· {item.nameEn}</small></h3><p>{adminText(locale, "coordinateHelp")}</p></div>
                <div className="admin-item-actions"><button type="button" className="admin-link" onClick={() => setDestinationForm(item)}>{adminText(locale, "edit")}</button><button type="button" className="admin-link danger" disabled={busy} onClick={() => void deleteItem("destinations", item.id, item.nameMn)}>{adminText(locale, "hide")}</button>{role === "owner" && <button type="button" className="admin-link danger" disabled={busy} onClick={() => void deleteItem("destinations", item.id, item.nameMn, true)}>{adminText(locale, "permanentDelete")}</button>}<AdminHistory entityType="destination" entityId={item.id} locale={locale} onRestored={() => setRevisionRefresh((value) => value + 1)} /></div>
              </article>)}</div>
              {destinationForm && <form className="admin-form admin-editor" onSubmit={saveDestination}>
                <h3>{adminText(locale, destinationForm.id ? "editDestination" : "newDestination")}</h3>
                <div className="admin-two">
                  <label>{adminText(locale, "name")} · {adminText(locale, "mongolian")}<input required value={destinationForm.nameMn} onChange={(e) => setDestinationForm({ ...destinationForm, nameMn: e.target.value })} /></label>
                  <label>{adminText(locale, "name")} · {adminText(locale, "english")}<input required value={destinationForm.nameEn} onChange={(e) => setDestinationForm({ ...destinationForm, nameEn: e.target.value })} /></label>
                  <label>{adminText(locale, "description")} · {adminText(locale, "mongolian")}<textarea rows={3} value={destinationForm.descriptionMn} onChange={(e) => setDestinationForm({ ...destinationForm, descriptionMn: e.target.value })} /></label>
                  <label>{adminText(locale, "description")} · {adminText(locale, "english")}<textarea rows={3} value={destinationForm.descriptionEn} onChange={(e) => setDestinationForm({ ...destinationForm, descriptionEn: e.target.value })} /></label>
                </div>
                <div className="admin-two">
                  <label>{adminText(locale, "latitude")}<input type="number" step="any" min="-90" max="90" required value={destinationForm.latitude} onChange={(e) => setDestinationForm({ ...destinationForm, latitude: Number(e.target.value) })} /></label>
                  <label>{adminText(locale, "longitude")}<input type="number" step="any" min="-180" max="180" required value={destinationForm.longitude} onChange={(e) => setDestinationForm({ ...destinationForm, longitude: Number(e.target.value) })} /></label>
                </div>
                <label className="concierge-full">{adminText(locale, "coordinateSourceLabel")}
                  <input type="url" maxLength={500} value={destinationForm.coordinateSource} onChange={(e) => setDestinationForm({ ...destinationForm, coordinateSource: e.target.value })} />
                </label>
                <p className="admin-help">{adminText(locale, "coordinateHelp")}</p>
                <label className="admin-check"><input type="checkbox" checked={destinationForm.coordinatesVerified} onChange={(e) => setDestinationForm({ ...destinationForm, coordinatesVerified: e.target.checked })} /> {adminText(locale, "checkedCoordinates")}</label>
                <label>{adminText(locale, "displayOrder")}<input type="number" min="0" max="10000" value={destinationForm.orderIndex} onChange={(e) => setDestinationForm({ ...destinationForm, orderIndex: Number(e.target.value) })} /></label>
                <label className="concierge-full">{adminText(locale, "destinationPhoto")}
                  <ImagePicker locale={locale} imageKey={destinationForm.imageKey} focalX={destinationForm.focalX} focalY={destinationForm.focalY} altMn={destinationForm.altMn || destinationForm.nameMn} altEn={destinationForm.altEn || destinationForm.nameEn} aspectRatio={4 / 3}
                    onChange={(value) => setDestinationForm({ ...destinationForm, imageKey: value.imageKey, focalX: value.focalX, focalY: value.focalY, altMn: value.altMn, altEn: value.altEn })} />
                </label>
                <label className="admin-check"><input type="checkbox" checked={destinationForm.isPublished} onChange={(e) => setDestinationForm({ ...destinationForm, isPublished: e.target.checked })} /> {adminText(locale, "publishedOnSite")}</label>
                <div className="admin-form-actions admin-save-bar"><button type="submit" className="btn" disabled={busy}>{busy ? adminText(locale, "saving") : adminText(locale, "save")}</button><button type="button" className="admin-link" onClick={() => setDestinationForm(null)}>{adminText(locale, "cancel")}</button></div>
              </form>}
            </section>
          )}
          {tab === "quotes" && detailId && quotes.some((item) => item.id === detailId) && requestDetail(quotes.find((item) => item.id === detailId)!)}
          {tab === "quotes" && !(detailId && quotes.some((item) => item.id === detailId)) && (
            <section className="admin-panel dashboard-requests">
              <div className="admin-panel-heading"><h2 className="sr-only">{adminText(locale, "quotes")}</h2><div className="request-tools">
                <span className="admin-count">{quotes.length} {adminText(locale, "recentRequests")}</span>
                {!preview && <button type="button" className="btn" onClick={() => setPhoneDraft(phoneDraft ? null : blankPhoneDraft())}>＋ {locale === "mn" ? "Утсаар ирсэн хүсэлт" : "Request by phone"}</button>}
                <button type="button" className="admin-link" disabled={visibleQuotes.length === 0} onClick={exportRequests}>⇩ {locale === "mn" ? "Excel-д татах" : "Export to Excel"}</button>
              </div></div>
              {phoneDraft && (
                <form className="admin-form request-phone" onSubmit={(event) => void savePhoneRequest(event)}>
                  <h3>{locale === "mn" ? "Утсаар ирсэн хүсэлт бүртгэх" : "Enter a request taken by phone"}</h3>
                  <div className="admin-two">
                    <label>{locale === "mn" ? "Нэр" : "Name"}<input required minLength={2} maxLength={80} value={phoneDraft.name} onChange={(event) => setPhoneDraft({ ...phoneDraft, name: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Утас" : "Phone"}<input required type="tel" maxLength={30} value={phoneDraft.phone} onChange={(event) => setPhoneDraft({ ...phoneDraft, phone: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Имэйл (заавал биш)" : "Email (optional)"}<input type="email" maxLength={120} value={phoneDraft.email} onChange={(event) => setPhoneDraft({ ...phoneDraft, email: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Байгууллага (заавал биш)" : "Organisation (optional)"}<input maxLength={120} value={phoneDraft.org} onChange={(event) => setPhoneDraft({ ...phoneDraft, org: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Үйлчилгээ" : "Service"}<select value={phoneDraft.service} onChange={(event) => setPhoneDraft({ ...phoneDraft, service: event.target.value as PhoneDraft["service"] })}>{(["charter", "catering", "photography", "vehicle"] as const).map((id) => <option key={id} value={id}>{serviceName(locale, id)}</option>)}</select></label>
                    <label>{locale === "mn" ? "Харилцах хэл" : "Client's language"}<select value={phoneDraft.locale} onChange={(event) => setPhoneDraft({ ...phoneDraft, locale: event.target.value as TextLocale })}><option value="mn">Монгол</option><option value="en">English</option></select></label>
                    <label>{locale === "mn" ? "Хаанаас" : "From"}<input required minLength={2} maxLength={120} value={phoneDraft.from} onChange={(event) => setPhoneDraft({ ...phoneDraft, from: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Хаашаа" : "To"}<input required minLength={2} maxLength={120} value={phoneDraft.to} onChange={(event) => setPhoneDraft({ ...phoneDraft, to: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Огноо" : "Date"}<input required type="date" value={phoneDraft.date} onChange={(event) => setPhoneDraft({ ...phoneDraft, date: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Цаг (заавал биш)" : "Time (optional)"}<input type="time" value={phoneDraft.time} onChange={(event) => setPhoneDraft({ ...phoneDraft, time: event.target.value })} /></label>
                    <label>{locale === "mn" ? "Хүний тоо" : "People"}<input required type="number" min={1} max={500} value={phoneDraft.pax} onChange={(event) => setPhoneDraft({ ...phoneDraft, pax: event.target.value })} /></label>
                    {phoneDraft.service === "charter" && <label className="admin-check"><input type="checkbox" checked={phoneDraft.roundTrip} onChange={(event) => setPhoneDraft({ ...phoneDraft, roundTrip: event.target.checked })} /> {adminText(locale, "return")}</label>}
                    <label>{locale === "mn" ? "Тэмдэглэл" : "Notes"}<textarea rows={3} maxLength={1000} value={phoneDraft.notes} onChange={(event) => setPhoneDraft({ ...phoneDraft, notes: event.target.value })} /></label>
                  </div>
                  <div className="admin-form-actions"><button className="btn" type="submit" disabled={busy}>{busy ? adminText(locale, "saving") : (locale === "mn" ? "Хүсэлт бүртгэх" : "Save the request")}</button><button type="button" className="admin-link" onClick={() => setPhoneDraft(null)}>{adminText(locale, "cancel")}</button></div>
                </form>
              )}
              <div className="request-filters" role="group" aria-label={locale === "mn" ? "Төлөвөөр шүүх" : "Filter by status"}>{["all", "requested", "in_review", "quoted", "approved", "confirmed", "completed", "declined", "expired", "closed"].map((status) => <button type="button" key={status} aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)}>{status === "all" ? (locale === "mn" ? "Бүгд" : "All requests") : adminStatusText(locale, status)} <span className="request-filter-count">{status === "all" ? quotes.length : quotes.filter((item) => item.status === status).length}</span></button>)}</div>
              <label className="request-service-filter">{locale === "mn" ? "Үйлчилгээгээр шүүх" : "Filter by service"}<select value={serviceFilter} onChange={e=>setServiceFilter(e.target.value)}><option value="all">{locale === "mn" ? "Бүх үйлчилгээ" : "All services"}</option>{(["charter","catering","photography","vehicle"] as const).map(id=><option key={id} value={id}>{serviceName(locale,id)}</option>)}</select><span role="status">{visibleQuotes.length} / {quotes.length}</span></label>
              {(query || statusFilter !== "all" || serviceFilter !== "all") && <button className="admin-link dashboard-clear" type="button" onClick={() => {setQuery("");setStatusFilter("all");setServiceFilter("all");}}>{locale === "mn" ? "Шүүлтүүр цэвэрлэх" : "Clear filters"}</button>}
              {visibleQuotes.length === 0 ? <div className="admin-empty">{query || statusFilter !== "all" || serviceFilter !== "all" ? (locale === "mn" ? "Тохирох хүсэлт олдсонгүй. Хайлтаа өөрчилнө үү." : "No matching requests. Try another search or status.") : adminText(locale, "noRequests")}</div> : <div className="admin-table-wrap"><table className="admin-table" role="table">
                <thead role="rowgroup"><tr role="row"><th role="columnheader">{adminText(locale, "request")}</th><th role="columnheader">{adminText(locale, "routeAndDate")}</th><th role="columnheader">{adminText(locale, "contact")}</th><th role="columnheader">{adminText(locale, "passengers")}</th><th role="columnheader">{adminText(locale, "workflow")}</th></tr></thead>
                <tbody role="rowgroup">{visibleQuotes.map((item) => {
                  const quoteRevisions = revisions.filter((revision) => revision.quote_id === item.id);
                  const quoteHistory = history.filter((entry) => entry.quote_id === item.id);
                  return (
                    <Fragment key={item.id}>
                      <tr role="row" className={isOverdue(item) ? "is-overdue" : undefined}>
                        <td role="cell" data-label={adminText(locale, "request")}><button type="button" className="admin-link request-open" onClick={() => setDetailId(item.id)}><strong>{item.name}</strong></button><small>{item.id}</small><small>{formatShortDay(item.created_at, locale)}</small>{item.notes && <p className="request-note-line">{noteText(item.notes)}</p>}</td>
                        <td role="cell" data-label={adminText(locale, "routeAndDate")}>{item.origin} → {item.destination}<small>{isOverdue(item) && <b className="request-overdue">{locale === "mn" ? "Огноо өнгөрсөн · " : "Date passed · "}</b>}{formatShortDay(item.flight_date, locale)}{item.flight_time && ` · ${item.flight_time}`}{item.round_trip ? ` · ${adminText(locale, "return")}` : ""}</small></td>
                        <td role="cell" data-label={adminText(locale, "contact")}>{item.name}<small><a href={`tel:${item.phone}`}>{item.phone}</a></small>{item.email && <small><a href={`mailto:${item.email}`}>{item.email}</a></small>}</td>
                        <td role="cell" data-label={adminText(locale, "passengers")}><small>{serviceName(locale, item.service ?? "charter")}</small>{item.passengers}<small>{item.service === "charter" || !item.service ? (locale === "mn" ? "зорчигч" : "passengers") : (locale === "mn" ? "зочин / оролцогч" : "guests / participants")}</small></td>
                        <td role="cell" data-label={adminText(locale, "workflow")}>
                          {workflowActions(item)}
                        </td>
                      </tr>
                      {(quoteFormId === item.id || mailQuoteId === item.id || quoteRevisions.length > 0 || quoteHistory.length > 0) && (
                        <tr className="admin-workflow-row" role="row"><td role="cell" colSpan={5}>
                          {workflowDetails(item)}
                        </td></tr>
                      )}
                    </Fragment>
                  );
                })}</tbody>
              </table></div>}
            </section>
          )}
          {tab === "flights" && (
            <div className="flight-operations-stack">
              <FlightCompletionScreen locale={locale} />
              {role === "owner" && <FlightBaselineEditor locale={locale} />}
            </div>
          )}
          {tab === "customers" && can("dispatcher") && <CustomersAdmin locale={locale} role={role} />}
          {tab === "routes" && can("content_editor") && <RoutesAdmin locale={locale} />}
          {tab === "hr" && can("hr") && <HrAdmin locale={locale} />}
          {tab === "users" && role === "owner" && <AdminUsers locale={locale} />}
          {tab === "today" && !preview && <TodayPanel locale={locale} onOpen={(next, filter) => openTab(next, filter)} onOpenRequest={(id) => { openTab("quotes"); setDetailId(id); }} onNewRequest={can("dispatcher") ? () => { openTab("quotes"); setDetailId(""); setPhoneDraft(blankPhoneDraft()); } : undefined} onCalendar={can("dispatcher") ? () => openTab("calendar") : undefined} onAddCustomer={can("dispatcher") ? () => openTab("customers") : undefined} editSiteHref={can("content_editor") || can("dispatcher") ? `/api/edit-mode?to=/${locale}` : undefined} />}
          {tab === "settings" && !preview && role === "owner" && <SettingsAdmin locale={locale} />}
          {tab === "reports" && !preview && can("dispatcher") && <ReportsAdmin locale={locale} />}
          {tab === "inbox" && !preview && can("dispatcher") && <InboxAdmin locale={locale} />}
          {!preview && can("content_editor") && (
            <>
              {tab === "website" && <WebsiteEditor locale={locale} onOpenScreen={(screen) => { if (tabs.some((item) => item.id === screen)) openTab(screen as Tab); }} />}
              {tab === "media" && <MediaLibrary locale={locale} />}
              {tab === "seo" && <SeoAdmin locale={locale} />}
              {tab === "banner" && <BannerAdmin locale={locale} />}
              {tab === "blog" && <BlogAdmin locale={locale} />}
              {tab === "services" && <ServicesAdmin locale={locale} />}
              {tab === "shop" && <ShopAdmin locale={locale} />}
            </>
          )}
          {tab === "calendar" && !preview && can("dispatcher") && <FlightCalendar locale={locale} onOpen={(id) => { openTab("quotes"); setDetailId(id); }} />}
          {tab === "schedule" && !preview && can("dispatcher") && <FlightSchedule locale={locale} onOpen={(id) => { openTab("quotes"); setDetailId(id); }} />}
          {tab === "coordinates" && !preview && can("dispatcher") && <CoordinateTool locale={locale} quotes={quotes} initialId={coordinateId} busy={busy}
            onSave={(id, point, label) => quoteAction({ action: "coordinates", id, lat: point?.lat ?? null, lng: point?.lng ?? null, label })} />}
          {tab === "templates" && role === "owner" && !preview && <EmailTemplatesAdmin locale={locale} />}
          {tab === "profile" && !preview && <MyProfile locale={locale} />}
          {tab === "notifications" && role === "owner" && <NotificationsAdmin locale={locale} />}
        </>}
      </main>
    </div>
  );
}
