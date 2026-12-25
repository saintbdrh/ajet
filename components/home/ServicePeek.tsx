"use client";

import Link from "next/link";
import { useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { SERVICE_REQUEST_EVENT } from "@/components/booking/RequestForm";
import type { CharterServiceId } from "@/lib/charter-services";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";
import Rail from "@/components/home/Rail";
import PartnerMark from "@/components/booking/PartnerMark";
import type { PartnerId } from "@/lib/partners";
import ImageSlideshow from "@/components/home/ImageSlideshow";
import styles from "@/components/home/HomeEditorial.module.css";

// Services and destinations as full photo cards with only their names (the blog cards' look), in a grid or, with `rail`, a row that
// slides sideways (the home page's Popular Flight Destinations). Pressing a card grows it into a window over the blurred page
// (lib/grow-open.ts, as BlogPeek does) with the text, the facts, more photos and the request button (which swaps this window for
// the request form), or for a card that is not a service (`book` unset) a link to its page. A click with Ctrl/Cmd/Shift, or without
// script, still opens the card's own page.

/** `slot`: the home photo slot, marked on the card so the on-site editor can swap it (components/editor/bind.ts). */
type Photo = { src: string; srcSet?: string; alt: string; style?: CSSProperties; slot?: string };
export type PeekService = {
  id: string; book?: CharterServiceId; title: string; href: string; photo: Photo;
  paragraphs: string[]; lists: { title?: string; items: string[] }[]; facts: string[]; gallery: Photo[];
  /** No button in the window (a card staff added without a link). */
  noButton?: boolean;
  /** The partners the service is run with: each logo with its description (one or more paragraphs) under "Partner(s)". */
  partners?: { label: string; items: { id: PartnerId; about: string[] }[] };
};

const CardPhoto = ({ photo, title, sizes }: { photo: Photo; title: string; sizes: string }) => (
  <img src={photo.src} srcSet={photo.srcSet} sizes={sizes} alt={photo.alt || title} loading="lazy" decoding="async" style={photo.style} data-slot={photo.slot} />
);

type RailProps = { heading: ReactNode; label: string };

/** `list`: the website editor's name for the cards (data-ajet-list), so they can be arranged and hidden there. */
export default function ServicePeek({ services, labels, rail, editorial = false, editorialLabel, list }: {
  services: PeekService[]; labels: { close: string; book: string; more: string; previous: string; next: string }; rail?: RailProps; editorial?: boolean; editorialLabel?: string; list?: string;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const [shown, setShown] = useState<PeekService | null>(null);
  const close = () => growClose(dialog.current);
  const slides = (service: PeekService) => [service.photo, ...service.gallery]
    .map((photo) => ({ ...photo, alt: photo.alt || service.title }));

  function peek(service: PeekService, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, event.currentTarget.closest("li"), () => flushSync(() => setShown(service)));
  }

  // The request form is its own dialog (ServiceRequestDialog): close this one first, then open that one without a grow, so the two
  // never share the transition name.
  function book(id: CharterServiceId) {
    dialog.current?.close();
    window.dispatchEvent(new CustomEvent(SERVICE_REQUEST_EVENT, { detail: { id, from: null } }));
  }

  // `anchors`: give each card its id as an anchor (the Services page grid; the home rail repeats some services, so it has none).
  const cards = (anchors: boolean) => services.map((service, index) => (
    editorial ? (
      <li key={service.id} id={anchors ? service.id : undefined} data-ajet-item={list ? service.id : undefined} className={`${styles.destinationRow}${index % 2 === 1 ? ` ${styles.photoRight}` : ""}`}>
        <Link className={styles.destinationPhoto} href={service.href} aria-label={service.title} onClick={(event) => peek(service, event)}>
          <CardPhoto photo={service.photo} title={service.title} sizes="(max-width: 760px) 100vw, 68vw" />
        </Link>
        <div className={styles.destinationCopy}>
          <p className={styles.destinationEyebrow}><span>{String(index + 1).padStart(2, "0")}</span>{editorialLabel}</p>
          <h3><Link href={service.href} data-ajet-open="" onClick={(event) => peek(service, event)}>{service.title}</Link></h3>
          {service.paragraphs[0] && <p className={styles.destinationDescription}>{service.paragraphs[0]}</p>}
          <Link className={styles.destinationLink} href={service.href} onClick={(event) => peek(service, event)}>
            {labels.more}
          </Link>
        </div>
      </li>
    ) : (
      <li key={service.id} id={anchors ? service.id : undefined} className="nd-blog-card">
        <CardPhoto photo={service.photo} title={service.title} sizes="(max-width: 760px) 80vw, 33vw" />
        <div>
          <h3><Link className="nd-stretch" href={service.href} data-ajet-open="" onClick={(event) => peek(service, event)}>{service.title}</Link></h3>
        </div>
      </li>
    )
  ));

  return (
    <>
      {editorial ? (
        <ol className={styles.destinationList} data-ajet-list={list}>{cards(false)}</ol>
      ) : rail ? (
        <Rail {...rail}>{cards(false)}</Rail>
      ) : (
        <div className="fig-wrap nd-service-peek"><ul className="nd-blog-cards nd-blog-cards--three">{cards(true)}</ul></div>
      )}
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek service-peek" aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {shown && (
          <div className="booking-dialog__inner">
            <ImageSlideshow key={shown.id} className={`service-dialog__photo ${styles.dialogSlideshow}`}
              imageClassName={styles.destinationSlideImage} images={slides(shown).map((photo) => ({ src: photo.src, srcSet: photo.srcSet, alt: photo.alt, style: photo.style, slot: photo.slot }))}
              labels={{ previous: labels.previous, next: labels.next }} />
            <div className="booking-dialog__head">
              <h2 id={titleId}>{shown.title}</h2>
              <button type="button" className="booking-dialog__close" aria-label={labels.close} onClick={close}>×</button>
            </div>
            {/* No facts line (price, time, route) in the pop-up (client, 24 December 2026). */}
            <div className="blog-peek__text">
              {shown.paragraphs.map((text) => <p key={text}>{text}</p>)}
              {shown.lists.map((list, index) => (
                <div key={index}>
                  {list.title && <h3>{list.title}</h3>}
                  <ul>{list.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              ))}
            </div>
            {shown.partners && (
              <section className="service-peek__partners" aria-label={shown.partners.label}>
                <p className="partner-badge__label">{shown.partners.label}</p>
                <ul>
                  {shown.partners.items.map((partner) => (
                    <li key={partner.id}>
                      <PartnerMark id={partner.id} size="md" light />
                      <div>{partner.about.map((text) => <p key={text}>{text}</p>)}</div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {shown.noButton ? null : shown.book
              ? <button type="button" className="nd-button nd-button--small" onClick={() => book(shown.book!)}>{labels.book}</button>
              : <Link className="nd-button nd-button--small" href={shown.href}>{labels.more}</Link>}
          </div>
        )}
      </dialog>
    </>
  );
}
