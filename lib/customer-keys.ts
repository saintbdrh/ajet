// How two requests are recognised as the same customer. Pure and dependency-free so it can be unit-tested.
//
// A phone number and an email address are each reduced to a "key": the same person writing "+976 9911-2233" and
// "99112233", or "Bat@Example.com" and "bat@example.com", gets the same key. Keys are what customers are matched on.

/**
 * Digits only. A Mongolian number with its country code (+976, 976 or 00976) becomes its 8 local digits, so
 * "+976 9911-2233", "00976 99112233" and "99112233" are all "99112233". Other numbers keep all their digits.
 * Too short to be a number (under 6 digits) gives "".
 */
export function phoneKey(input: string): string {
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (/^00976\d{8}$/.test(digits)) local = digits.slice(5);
  else if (/^976\d{8}$/.test(digits)) local = digits.slice(3);
  return local.length >= 6 && local.length <= 15 ? local : "";
}

/** Lower-case, trimmed; "" when it does not look like an email address. */
export function emailKey(input: string): string {
  const value = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254 ? value : "";
}

export type CustomerKeys = { phoneKey: string; emailKey: string };

export const customerKeys = (phone: string, email: string): CustomerKeys => ({ phoneKey: phoneKey(phone), emailKey: emailKey(email) });

/** A customer needs at least one way to be recognised again. */
export const hasContactKey = (keys: CustomerKeys): boolean => keys.phoneKey !== "" || keys.emailKey !== "";

/** The tags a customer can carry (migration 0017 allows exactly these). */
export const customerTags = ["vip", "corporate", "agency", "government"] as const;
export type CustomerTag = (typeof customerTags)[number];

/** Flights flown: those completed through the system plus those staff entered by hand. */
export const flightsTotal = (systemFlights: number, manualFlights: number): number => Math.max(0, systemFlights) + Math.max(0, manualFlights);
