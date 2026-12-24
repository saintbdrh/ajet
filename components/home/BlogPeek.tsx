"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { growClose, growOpen } from "@/lib/grow-open";
import { useSwipeClose } from "@/lib/swipe-close";
import ImageSlideshow, { type SlideshowImage } from "@/components/home/ImageSlideshow";
import PartnerMark from "@/components/booking/PartnerMark";
import type { PartnerBadge } from "@/lib/partners";
import styles from "@/components/home/HomeEditorial.module.css";

// The home page's blog posts as wide panels in the Lounge feature's style: three in view, the rest a scroll down inside the section
// (on a phone, a row that swipes). Pressing a story grows it
// into a window over the blurred page (lib/grow-open.ts) with the whole post: the photos stay at the top while the text scrolls.
// There are no post pages (removed 23 December 2026); without script a link jumps to its panel.
// The Partners section under the blog uses the same panels with `eyebrow="PARTNER"`, the partner's logo in the photo's top corner.

/** `images`: the first is the panel's photo; the window shows them all. `opening`: every paragraph (the panel shows the first). */
/** `partner`: a post about a partner shows its logo (when it has one) above the title in the window. */
export type PeekPost = { id: string; title: string; href: string; opening: string[]; images: SlideshowImage[]; partner?: PartnerBadge };

export default function BlogPeek({ posts, labels, heading, label, eyebrow = "JOURNAL" }: {
  posts: PeekPost[];
  labels: { discover: string; close: string; previous: string; next: string };
  heading: ReactNode;
  label: string;
  eyebrow?: string;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useSwipeClose(dialog, "close");
  const [shown, setShown] = useState<PeekPost | null>(null);
  const close = () => growClose(dialog.current);
  const list = useRef<HTMLOListElement>(null);

  // Wider than a phone the panels stack inside the section's own scroll box (24 December 2026): each sticks a little below the one
  // before, and a panel the next one covers shrinks and dims a little (--cover, 0 to 1). Off for reduced motion.
  useEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    const wide = window.matchMedia("(min-width: 761px)");
    if (rows.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      rows.forEach((row, index) => {
        const next = rows[index + 1];
        if (!wide.matches || !next) { row.style.removeProperty("--cover"); return; }
        const box = row.getBoundingClientRect();
        const cover = Math.min(1, Math.max(0, (box.bottom - next.getBoundingClientRect().top) / box.height));
        row.style.setProperty("--cover", cover.toFixed(3));
      });
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    // The section's own scroll box moves the panels; the page's scroll does not change how they overlap.
    const box = list.current?.parentElement;
    update();
    box?.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => { box?.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); cancelAnimationFrame(frame); };
  }, [posts.length]);

  function peek(post: PeekPost, event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    growOpen(dialog.current, event.currentTarget.closest("li"), () => flushSync(() => setShown(post)));
  }

  return (
    <>
      <div className="fig-wrap nd-rail__head">{heading}</div>
      <div className={styles.blogScroll} role="region" aria-label={label}>
        <ol ref={list} className={`${styles.destinationList} ${styles.blogStoryList}`}>
          {posts.map((post, index) => (
            <li key={post.id} id={post.id} style={{ "--i": index } as CSSProperties} className={`${styles.destinationRow}${index % 2 === 0 ? ` ${styles.photoRight}` : ""}`}>
              {post.images.length > 0
                ? <Link className={styles.destinationPhoto} href={post.href} aria-label={post.title} onClick={(event) => peek(post, event)}>
                    <img src={post.images[0].src} srcSet={post.images[0].srcSet} sizes="(max-width: 760px) 82vw, 68vw"
                      alt={post.images[0].alt} loading="lazy" decoding="async" style={post.images[0].style} />
                    {post.partner?.logo && <span className={styles.photoLogo}><PartnerMark id={post.partner} size="md" light /></span>}
                  </Link>
                : <div className={styles.destinationPhoto} aria-hidden="true" />}
              <div className={styles.destinationCopy}>
                <p className={styles.destinationEyebrow}><span>{String(index + 1).padStart(2, "0")}</span> {eyebrow}</p>
                <h3><Link href={post.href} data-ajet-open="" onClick={(event) => peek(post, event)}>{post.title}</Link></h3>
                {post.opening[0] && <p className={styles.destinationDescription}>{post.opening[0]}</p>}
                <Link className={styles.destinationLink} href={post.href} onClick={(event) => peek(post, event)}>
                  {labels.discover}
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <dialog ref={dialog} className="booking-dialog service-dialog blog-peek blog-peek--post" aria-labelledby={titleId}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {shown && (
          <div className="booking-dialog__inner">
            {shown.images.length > 0 && <ImageSlideshow key={shown.id} className={`service-dialog__photo ${styles.dialogSlideshow}`}
              imageClassName={styles.destinationSlideImage} images={shown.images} labels={{ previous: labels.previous, next: labels.next }} />}
            <button type="button" className="booking-dialog__close blog-peek__close" aria-label={labels.close} onClick={close}>×</button>
            <div className="blog-peek__scroll">
              {shown.partner?.logo && <p className="nd-article__partner"><PartnerMark id={shown.partner} size="md" light /></p>}
              <div className="booking-dialog__head"><h2 id={titleId}>{shown.title}</h2></div>
              <div className="blog-peek__text">{shown.opening.map((text, index) => <p key={index}>{text}</p>)}</div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
