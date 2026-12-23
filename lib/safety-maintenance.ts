// Safety & Maintenance content for the home page (Аюулгүй ажиллагаа), in one place so it can be filled in as the operator confirms it.
//
// RULES: publish only what the operator (Anu) has confirmed. Nothing here may invent a partnership, an approval, a certificate, an
// interval or a capability. An entry with `status: "pending"` is shown clearly marked "to be confirmed" and without detail; it gets
// its text, logo and `status: "confirmed"` only once the operator supplies them in writing (and permission to use the logo).
//
// STILL TO BE SUPPLIED BY ANU:
// - a description of the work MIAT Technics and Salus Aviation perform for A-JET
// - maintenance schedules and inspection intervals; technical service descriptions; aircraft-specific (EC145) requirements
// - the official safety statement
import type { Locale, TextLocale } from "@/lib/i18n";
import { registerUiText } from "@/lib/ui-text-registry";
import { withZh } from "@/lib/zh";

type L = Record<TextLocale, string>;
export type Status = "confirmed" | "pending";

export type MaintenancePartner = {
  id: string;
  /** Null until the operator names the partner. */
  name: L | null;
  /** Public path of the official logo (public/img/partners/...), null until supplied with permission. */
  logo: string | null;
  /** What the partner does for A-JET, once confirmed. */
  description: L | null;
  status: Status;
};

export const maintenancePartners: MaintenancePartner[] = [
  // Named with their logos by the client (23 December 2026); what each one does for A-JET is still to be supplied.
  { id: "miat", name: { mn: "MIAT Technics", en: "MIAT Technics" }, logo: "/img/partners/miat-technics-light.png", description: null, status: "confirmed" },
  { id: "international", name: { mn: "Salus Aviation", en: "Salus Aviation" }, logo: "/img/partners/salus-light.svg", description: null, status: "confirmed" },
];

export type MaintenanceItem = { id: string; title: L; detail: L | null; status: Status };

/** "Scheduled Maintenance & Inspections": intervals and inspections, each with its detail once confirmed. */
export const maintenanceSchedule: MaintenanceItem[] = [
  { id: "intervals", title: { mn: "Техникийн үйлчилгээний давтамж", en: "Maintenance intervals" }, detail: null, status: "pending" },
  { id: "inspections", title: { mn: "Төлөвлөгөөт үзлэг", en: "Scheduled inspections" }, detail: null, status: "pending" },
  { id: "aircraft", title: { mn: "EC145-ийн тусгай шаардлага", en: "Aircraft-specific requirements (EC145)" }, detail: null, status: "pending" },
];

/** Types of maintenance and technical service, published one by one as the operator confirms them. */
export const maintenanceTypes: MaintenanceItem[] = [
  { id: "scheduled", title: { mn: "Төлөвлөгөөт засвар үйлчилгээ", en: "Scheduled maintenance" }, detail: null, status: "pending" },
  { id: "servicing", title: { mn: "Техникийн үйлчилгээ", en: "Technical servicing" }, detail: null, status: "pending" },
  { id: "components", title: { mn: "Эд анги, системийн шалгалт", en: "Component and system checks" }, detail: null, status: "pending" },
];

export const safetyMaintenanceText = withZh({
  mn: {
    maintenanceTitle: "Техникийн үйлчилгээ, хамтрагчид", partners: "Техникийн үйлчилгээний түнш", schedule: "Төлөвлөгөөт засвар үйлчилгээ, үзлэг", types: "Засвар үйлчилгээний төрөл",
    pending: "Баталгаажуулж байна", logoPending: "Албан ёсны лого удахгүй", unnamed: "Олон улсын техникийн үйлчилгээний түнш",
    pendingNote: "Оператор баталгаажуулсны дараа дэлгэрэнгүй мэдээллийг нийтэлнэ.",
  },
  en: {
    maintenanceTitle: "Maintenance and partners", partners: "Maintenance partner", schedule: "Scheduled Maintenance & Inspections", types: "Types of maintenance",
    pending: "To be confirmed", logoPending: "Official logo to follow", unnamed: "International maintenance partner",
    pendingNote: "Details will be published once confirmed by the operator.",
  },
} as const);

// The admin Text screen can change these strings (lib/ui-text-registry.ts).
registerUiText("safetyMaintenance", safetyMaintenanceText);
