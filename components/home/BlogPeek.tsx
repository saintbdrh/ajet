"use client";

import Link from "next/link";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";
import ImageSlideshow, { type SlideshowImage } from "@/components/home/ImageSlideshow";
import PartnerMark from "@/components/booking/PartnerMark";
import type { PartnerId } from "@/lib/partners";
import styles from "@/components/home/HomeEditorial.module.css";

// The home page's blog posts as wide panels in the Lounge feature's style: three in view, the rest a scroll down inside the section
// (on a phone, a row that swipes). Pressing a story grows it
// into a window over the blurred page (lib/grow-open.ts). A modified click or a no-script visit still opens the article page.

/** `images`: the first is the panel's photo; the window shows them all. */
/** `partner`: a post about a partner shows its logo above the title in the window. */
export type PeekPost = { id: string; title: string; href: string; opening: string[]; images: SlideshowImage[]; partner?: PartnerId };

export default function BlogPeek({ posts, labels, heading, label }: {
  posts: PeekPost[];
  labels: { discover: string; readFull: string; close: string; previous: string; next: string };
  heading: ReactNode;
  label: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const [shown, setShown] = useState<PeekPost | null>(null);
  const close = () => growClose(dialog.current);

  function peek(post: PeekPost, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, event.currentTarget.closest("li"), () => flushSync(() => setShown(post)));
  }

  return (
    <>
      <div className="fig-wrap nd-rail__head">{heading}</div>
      <div className={styles.blogScroll} role="region" aria-label={label}>
        <ol className={`${styles.destinationList} ${styles.blogStoryList}`}>
          {posts.map((post, index) => (
            <li key={post.id} className={`${styles.destinationRow}${index % 2 === 0 ? ` ${styles.photoRight}` : ""}`}>
              {post.images.length > 0
                ? <Link className={styles.destinationPhoto} href={post.href} aria-label={post.title} onClick={(event) => peek(post, event)}>
                    <img src={post.images[0].src} srcSet={post.images[0].srcSet} sizes="(max-width: 760px) 82vw, 68vw"
                      alt={post.images[0].alt} loading="lazy" decoding="async" style={post.images[0].style} />
                  </Link>
                : <div className={styles.destinationPhoto} aria-hidden="true" />}
              <div className={styles.destinationCopy}>
                <p className={styles.destinationEyebrow}><span>{String(index + 1).padStart(2, "0")}</span> JOURNAL</p>
                <h3><Link href={post.href} onClick={(event) => peek(post, event)}>{post.title}</Link></h3>
                {post.opening[0] && <p className={styles.destinationDescription}>{post.opening[0]}</p>}
                <Link className={styles.destinationLink} href={post.href} onClick={(event) => peek(post, event)}>
                  {labels.discover}
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek" aria-labelledby="blog-peek-title"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {shown && (
          <div className="booking-dialog__inner">
            {shown.images.length > 0 && <ImageSlideshow key={shown.id} className={`service-dialog__photo ${styles.dialogSlideshow}`}
              imageClassName={styles.destinationSlideImage} images={shown.images} labels={{ previous: labels.previous, next: labels.next }} />}
            {shown.partner && <p className="nd-article__partner"><PartnerMark id={shown.partner} size="md" light /></p>}
            <div className="booking-dialog__head">
              <h2 id="blog-peek-title">{shown.title}</h2>
              <button type="button" className="booking-dialog__close" aria-label={labels.close} onClick={close}>×</button>
            </div>
            <div className="blog-peek__text">{shown.opening.map((text, index) => <p key={index}>{text}</p>)}</div>
            <Link className="nd-button nd-button--small" href={shown.href}>{labels.readFull}</Link>
          </div>
        )}
      </dialog>
    </>
  );
}
