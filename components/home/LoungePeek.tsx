"use client";

import Link from "next/link";
import { useRef, type MouseEvent } from "react";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";
import ImageSlideshow, { type SlideshowImage } from "@/components/home/ImageSlideshow";
import styles from "@/components/home/HomeEditorial.module.css";

// The home page's Lounge panel. Pressing it grows it into a window over the blurred page, as the destinations and blog stories do
// (lib/grow-open.ts). A modified click or a no-script visit still opens the Lounge page.
export default function LoungePeek({ href, title, kicker, intro, status, note, photo, labels }: {
  href: string; title: string; kicker: string; intro: string; status: string; note: string; photo: SlideshowImage;
  labels: { open: string; more: string; close: string; previous: string; next: string };
}) {
  const panel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const close = () => growClose(dialog.current);

  function peek(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, panel.current);
  }

  return (
    <>
      <div ref={panel} className={styles.loungeFeature}>
        <img className={styles.loungePhoto} src={photo.src} srcSet={photo.srcSet} sizes="(max-width: 760px) 100vw, 1100px"
          alt={photo.alt} loading="lazy" decoding="async" style={photo.style} data-slot={photo.slot} />
        <div className={styles.loungeBlur} aria-hidden="true" />
        <div className={styles.loungeScrim} aria-hidden="true" />
        <div className={styles.loungeCopy}>
          <p className={styles.loungeEyebrow}>{kicker}</p>
          <h2 id="home-lounge-title">{title}</h2>
          <p>{intro}</p>
          {status && <p className={styles.loungeStatus}>{status}</p>}
          <Link href={href} className={styles.loungeLink} onClick={peek}>{labels.open}<span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek service-peek" aria-labelledby="lounge-peek-title"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div className="booking-dialog__inner">
          <ImageSlideshow className={`service-dialog__photo ${styles.dialogSlideshow}`} imageClassName={styles.destinationSlideImage}
            images={[photo]} labels={{ previous: labels.previous, next: labels.next }} />
          <div className="booking-dialog__head">
            <h2 id="lounge-peek-title">{title}</h2>
            <button type="button" className="booking-dialog__close" aria-label={labels.close} onClick={close}>×</button>
          </div>
          {status && <p className="sr-facts">{status}</p>}
          <div className="blog-peek__text"><p>{intro}</p><p>{note}</p></div>
          <Link className="nd-button nd-button--small" href={href}>{labels.more}</Link>
        </div>
      </dialog>
    </>
  );
}
