import { z } from "zod";

// The admin Orders & enquiries screen (browser-safe types). Shop order requests come from the Merch shop, partner and investor
// enquiries from the Work With Us section; before this screen they were saved but nobody in the admin could see them.

export const ORDER_STATUSES = ["requested", "confirmed", "fulfilled", "cancelled"] as const;
export const INQUIRY_STATUSES = ["new", "read", "closed"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

type Localized = { mn: string; en: string };
export type ShopOrderItem = { productId: string; slug: string; name: Localized | string; variant: Localized | string | null; qty: number; unitMinor: number | null };

export type InboxOrder = {
  id: string; createdAt: string; updatedAt: string; updatedBy: string; locale: "mn" | "en"; status: OrderStatus;
  name: string; phone: string; email: string; address: string; note: string; staffNote: string;
  items: ShopOrderItem[]; totalMinor: number | null; currency: string;
};
export type InboxInquiry = {
  id: string; createdAt: string; updatedAt: string; updatedBy: string; locale: "mn" | "en"; status: InquiryStatus;
  kind: "partner" | "investor"; name: string; organization: string; email: string; phone: string; interest: string; message: string; staffNote: string;
};

export const STAFF_NOTE_MAX = 2000;
export const inboxUpdate = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("order"), id: z.string().min(1).max(64), status: z.enum(ORDER_STATUSES), staffNote: z.string().max(STAFF_NOTE_MAX) }),
  z.object({ kind: z.literal("inquiry"), id: z.string().min(1).max(64), status: z.enum(INQUIRY_STATUSES), staffNote: z.string().max(STAFF_NOTE_MAX) }),
]);
export type InboxUpdate = z.infer<typeof inboxUpdate>;

/** A name or option saved as `{ mn, en }` (or a plain string in older rows), in the reader's language. */
export function localized(value: Localized | string | null | undefined, locale: "mn" | "en"): string {
  if (!value) return "";
  return typeof value === "string" ? value : value[locale] || value.mn || value.en || "";
}
