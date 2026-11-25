"use client";

import type { ReactNode } from "react";
import { BOOKING_PREFILL_EVENT, type BookingPrefill } from "@/components/booking/CharterBookingForm";

/** A link to the booking form (#booking) that also fills it in (for example the Khagiin Khar Lake tour as the destination). */
export default function BookingPrefillLink({ prefill, className, children }: { prefill: BookingPrefill; className?: string; children: ReactNode }) {
  return (
    <a href="#booking" className={className} onClick={() => window.dispatchEvent(new CustomEvent<BookingPrefill>(BOOKING_PREFILL_EVENT, { detail: prefill }))}>
      {children}
    </a>
  );
}
