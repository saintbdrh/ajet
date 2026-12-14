"use client";

import { useEffect, useRef } from "react";
import CharterBookingForm, { BOOKING_PREFILL_EVENT, type ExtraPhotos } from "@/components/booking/CharterBookingForm";
import type { Locale } from "@/lib/i18n";
import { pageText } from "@/lib/text/page-text";

/**
 * The full flight request as a pop-up, so the home page stays short. It opens from the hero booking bar ("Get a price", which fills it
 * in), "Book Now" in the header, every "#booking" link on the page, and a direct link to /#booking. Escape, the close button or a
 * click outside closes it; closing removes #booking from the address so the next link opens it again.
 */
export default function BookingDialog({ locale, intro, replyTime, phone, extraPhotos }: {
  locale: Locale; intro: string; replyTime: string; phone: { label: string; href: string } | null; extraPhotos?: ExtraPhotos;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mn = locale === "mn";

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const open = () => { if (!element.open) element.showModal(); };
    const fromHash = () => { if (window.location.hash === "#booking") open(); };
    // A click on any link to #booking opens it, also when the address already ends in #booking (no hashchange then).
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href") ?? "";
      if (href === "#booking" || href.endsWith(`/${locale}#booking`)) { event.preventDefault(); open(); }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(BOOKING_PREFILL_EVENT, open);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(BOOKING_PREFILL_EVENT, open);
      document.removeEventListener("click", onClick);
    };
  }, [locale]);

  const onClose = () => { if (window.location.hash === "#booking") history.replaceState(null, "", window.location.pathname + window.location.search); };

  return (
    <dialog ref={dialog} id="booking" className="booking-dialog" aria-labelledby="booking-title" onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="booking-dialog__inner">
        <div className="booking-dialog__head">
          <div>
            <h2 id="booking-title">{pageText[mn ? "mn" : "en"].bookingDialog.bookYourFlight}</h2>
            {intro && <p className="booking-dialog__intro">{intro}</p>}
          </div>
          <button type="button" className="booking-dialog__close" aria-label={pageText[mn ? "mn" : "en"].bookingDialog.close} onClick={() => dialog.current?.close()}>×</button>
        </div>
        <CharterBookingForm locale={locale} replyTime={replyTime} phone={phone} extraPhotos={extraPhotos} />
      </div>
    </dialog>
  );
}
