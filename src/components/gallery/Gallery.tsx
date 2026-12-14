"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import Ask from "@/components/Ask";
import { buildGallery, exhibitIndexForDoc } from "@/lib/gallery/exhibits";
import { assessSupport, readDevice } from "@/lib/gallery/support";
import styles from "./Gallery.module.css";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Opening the gallery…</p>,
});

const { rooms, exhibits } = buildGallery();
const TRY_ANYWAY = "gallery:try-anyway";

export default function Gallery() {
  use(browser("The gallery checks WebGL, motion settings and the device before it opens."));

  const [device] = useState(readDevice);
  const support = assessSupport(device);
  const [tryAnyway, setTryAnyway] = useState(() => sessionStorage.getItem(TRY_ANYWAY) === "1");

  if (support.level === "none" || (support.level === "limited" && !tryAnyway)) {
    return (
      <div className={styles.gallery}>
        <div className={styles.notice} role="dialog" aria-labelledby="notice-title">
          <p className="eyebrow">Gallery</p>
          <h1 id="notice-title">
            {support.level === "none" ? "The gallery can't open here" : "The gallery may not suit this device"}
          </h1>
          {support.reasons.map((reason) => (
            <p key={reason} className="muted">
              {reason}
            </p>
          ))}
          <p className="muted">Everything in it is also on the regular site.</p>
          <div className="actions">
            <Link className="button primary" href="/">
              Go to the regular site
            </Link>
            {support.level === "limited" && (
              <button
                type="button"
                className="button"
                onClick={() => {
                  sessionStorage.setItem(TRY_ANYWAY, "1");
                  setTryAnyway(true);
                }}
              >
                Try anyway
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <Tour reducedMotion={device.reducedMotion} />;
}

function Tour({ reducedMotion }: { reducedMotion: boolean }) {
  const [index, setIndex] = useState(0);
  const [askOpen, setAskOpen] = useState(false);
  const exhibit = exhibits[index];
  const last = exhibits.length - 1;

  const go = useCallback((next: number) => setIndex(Math.max(0, Math.min(last, next))), [last]);

  const select = useCallback(
    (i: number) => {
      // Clicking the kiosk once you are standing at it opens Ask.
      if (i === index && exhibits[i].kind === "ai") setAskOpen(true);
      setIndex(i);
    },
    [index],
  );

  // The page behind the gallery should not scroll.
  useEffect(() => {
    document.documentElement.classList.add(styles.locked);
    return () => document.documentElement.classList.remove(styles.locked);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") go(index + 1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") go(index - 1);
      else if (event.key === "Escape") setAskOpen(false);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className={styles.gallery}>
      <div
        className={styles.stage}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") swipeStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(event.clientY - start.y)) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <Scene rooms={rooms} exhibits={exhibits} index={index} onSelect={select} reducedMotion={reducedMotion} />
      </div>

      <header className={styles.top}>
        <Link href="/" className={styles.back}>
          ← Regular site
        </Link>
        <button
          type="button"
          className={`button ${askOpen ? "" : "primary"}`}
          aria-expanded={askOpen}
          aria-controls="gallery-ask"
          onClick={() => setAskOpen((open) => !open)}
        >
          {askOpen ? "Close" : "Ask"}
        </button>
      </header>

      {askOpen && (
        <aside id="gallery-ask" className={styles.askPanel} aria-label="Ask about my work">
          <Ask
            action={(doc) => {
              const target = exhibitIndexForDoc(exhibits, doc.id);
              if (target < 0) return null;
              return (
                <button
                  type="button"
                  className={styles.showMe}
                  onClick={() => {
                    setIndex(target);
                    setAskOpen(false);
                  }}
                >
                  Show me
                </button>
              );
            }}
          />
        </aside>
      )}

      <section className={styles.card} aria-live="polite" aria-labelledby="exhibit-title">
        <p className="eyebrow">{exhibit.eyebrow}</p>
        <h1 id="exhibit-title" className={styles.title}>
          {exhibit.title}
        </h1>
        <p className={styles.subtitle}>{exhibit.subtitle}</p>
        <div className={styles.body}>
          {exhibit.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {exhibit.tags.length > 0 && (
          <ul className="tags">
            {exhibit.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        <div className={styles.cardActions}>
          {exhibit.kind === "ai" && (
            <button type="button" className="button primary" onClick={() => setAskOpen(true)}>
              Ask a question
            </button>
          )}
          {exhibit.links.map((link) =>
            link.external ? (
              <a key={link.href} href={link.href} className={styles.link} target="_blank" rel="noopener noreferrer">
                {link.label} ↗
              </a>
            ) : (
              <Link key={link.href} href={link.href} className={styles.link}>
                {link.label} →
              </Link>
            ),
          )}
        </div>
      </section>

      <nav className={styles.controls} aria-label="Exhibits">
        <button type="button" className="button" onClick={() => go(index - 1)} disabled={index === 0}>
          ← <span className={styles.wide}>Previous</span>
        </button>
        <ol className={styles.dots}>
          {exhibits.map((e, i) => (
            <li key={e.id}>
              <button
                type="button"
                className={styles.dot}
                aria-label={e.title}
                aria-current={i === index ? "step" : undefined}
                onClick={() => go(i)}
              />
            </li>
          ))}
        </ol>
        <button type="button" className="button" onClick={() => go(index + 1)} disabled={index === last}>
          <span className={styles.wide}>Next</span> →
        </button>
      </nav>
    </div>
  );
}
