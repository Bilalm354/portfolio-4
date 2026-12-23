"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type PointerEvent as ReactPointerEvent, use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import Ask from "@/components/Ask";
import {
  buildGallery,
  type Exhibit,
  exhibitIndexForDoc,
  exhibitIndexForQuery,
  exhibitQueryFor,
  placeIn,
  stopsIn,
  type Tab,
  TABS,
  tabOf,
  transitionBetween,
} from "@/lib/gallery/exhibits";
import { assessSupport, readDevice } from "@/lib/gallery/support";
import styles from "./Gallery.module.css";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Opening the gallery…</p>,
});

const { rooms, exhibits } = buildGallery();
const TRY_ANYWAY = "gallery:try-anyway";
/** When the camera jumps, in ms after the fade starts: just after the 150 ms CSS fade-out ends. */
const FADE_MS = 170;

export default function Gallery() {
  use(browser("The gallery checks WebGL, motion settings and the device before it opens."));

  const searchParams = useSearchParams();
  const initialIndex = exhibitIndexForQuery(exhibits, searchParams.get("exhibit"));
  const [device] = useState(readDevice);
  const support = assessSupport(device);
  const [tryAnyway, setTryAnyway] = useState(() => sessionStorage.getItem(TRY_ANYWAY) === "1");

  useEffect(() => {
    const background = [...document.querySelectorAll<HTMLElement>(".skip-link, .site-header, .site-footer")];
    for (const el of background) {
      el.inert = true;
      el.setAttribute("aria-hidden", "true");
    }
    return () => {
      for (const el of background) {
        el.inert = false;
        el.removeAttribute("aria-hidden");
      }
    };
  }, []);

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

  return <Tour reducedMotion={device.reducedMotion} initialIndex={initialIndex} />;
}

function Tour({ reducedMotion, initialIndex }: { reducedMotion: boolean; initialIndex: number }) {
  const [index, setIndex] = useState(initialIndex);
  const [askOpen, setAskOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  // What the camera shows. It trails `index` while the screen fades out for a jump.
  const [view, setView] = useState({ index: initialIndex, instant: true });
  const [veiled, setVeiled] = useState(false);
  // Interacting with the exhibit you are at: stepping closer, and its object's little show.
  const [closerAt, setCloserAt] = useState<number | null>(null);
  const [poke, setPoke] = useState({ index: -1, n: 0 });
  const exhibit = exhibits[index];
  const last = exhibits.length - 1;
  const place = placeIn(exhibits, index);

  useEffect(() => {
    const url = new URL(window.location.href);
    const query = exhibitQueryFor(exhibits[index]);
    if (query) url.searchParams.set("exhibit", query);
    else url.searchParams.delete("exhibit");
    const target = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (target !== current) window.history.replaceState(window.history.state, "", target);
  }, [index]);

  const go = useCallback(
    (next: number) => {
      setIndex(Math.max(0, Math.min(last, next)));
      setCloserAt(null);
      setMore(false);
    },
    [last],
  );

  const openTab = useCallback(
    (tab: Tab) => {
      go(stopsIn(exhibits, tab)[0]);
      setAskOpen(tab === "ask");
    },
    [go],
  );

  const select = useCallback(
    (i: number) => {
      if (i !== index) return go(i);
      // Clicking the exhibit you are at interacts with it.
      const { kind } = exhibits[i];
      if (kind === "ai") setAskOpen(true);
      if (kind === "project" || kind === "work") setCloserAt((at) => (at === i ? null : i));
      if (kind === "work") setPoke((p) => ({ index: i, n: p.n + 1 }));
    },
    [index, go],
  );

  // A doorway leads into its room, or back to the lobby from inside it.
  const enterRoom = useCallback(
    (room: Exhibit["room"]) => openTab(exhibit.room === room ? "lobby" : room),
    [exhibit.room, openTab],
  );

  // Slide to stops in the same room, so you see where you have moved; fade-cut to another room.
  const fadeStart = useRef<number | null>(null);
  useEffect(() => {
    if (index === view.index) return;
    const walk = transitionBetween(exhibits[view.index], exhibits[index]) === "walk";
    if (!reducedMotion && fadeStart.current === null && walk) {
      setView({ index, instant: false });
      return;
    }
    fadeStart.current ??= performance.now();
    setVeiled(true);
    const wait = Math.max(0, FADE_MS - (performance.now() - fadeStart.current));
    const timer = window.setTimeout(() => setView({ index, instant: true }), wait);
    return () => window.clearTimeout(timer);
  }, [index, view.index, reducedMotion]);

  // Lift the veil once the new view has had a frame or two to draw.
  useEffect(() => {
    if (!veiled || view.index !== index) return;
    const timer = window.setTimeout(() => {
      fadeStart.current = null;
      setVeiled(false);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [veiled, view.index, index]);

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

  // Frame exhibits in the space the tabs and caption leave free.
  const top = useRef<HTMLElement>(null);
  const caption = useRef<HTMLElement>(null);
  const [inset, setInset] = useState({ top: 0, bottom: 0 });
  useEffect(() => {
    const measure = () => {
      const t = top.current?.getBoundingClientRect();
      const c = caption.current?.getBoundingClientRect();
      if (!t || !c) return;
      const next = { top: Math.round(t.bottom), bottom: Math.round(window.innerHeight - c.top) };
      setInset((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (top.current) observer.observe(top.current);
    if (caption.current) observer.observe(caption.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [askOpen]);

  // A small label by the mouse pointer says what a click will do.
  const tip = useRef<HTMLDivElement>(null);
  const moveTip = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse" && tip.current) {
      tip.current.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 18}px)`;
    }
  };

  const closer = closerAt === view.index;
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const tabLabel = (tab: Tab) => TABS.find((t) => t.id === tab)!.label;
  const stepTo = (next: number) => {
    if (next < 0 || next > last) return null;
    const tab = tabOf(exhibits[next]);
    return tab === place.tab ? null : tabLabel(tab);
  };
  const prevRoom = stepTo(index - 1);
  const nextRoom = stepTo(index + 1);

  return (
    <div className={styles.gallery}>
      <div
        className={styles.stage}
        onPointerMove={moveTip}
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
        <Scene
          rooms={rooms}
          exhibits={exhibits}
          index={view.index}
          onSelect={select}
          reducedMotion={reducedMotion}
          instant={view.instant}
          closer={closer}
          poke={poke}
          onRoom={enterRoom}
          onHover={setHoverLabel}
          inset={inset}
        />
      </div>
      <div className={styles.veil} data-on={veiled || undefined} aria-hidden />
      <div ref={tip} className={styles.tip} data-on={(hoverLabel && !veiled) || undefined} aria-hidden>
        {hoverLabel}
      </div>

      <header ref={top} className={styles.top}>
        <Link href="/" className={styles.back} aria-label="Back to the regular site">
          ← <span className={styles.wide}>Regular site</span>
        </Link>
        <nav className={styles.tabs} aria-label="Rooms">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={styles.tab}
              aria-current={place.tab === tab.id ? "location" : undefined}
              onClick={() => openTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {askOpen && (
        <aside id="gallery-ask" className={styles.askPanel} aria-label="Ask about my work">
          <button type="button" className={styles.close} aria-label="Close Ask" onClick={() => setAskOpen(false)}>
            ×
          </button>
          <Ask
            placeholder="Ask a question…"
            action={(doc) => {
              const target = exhibitIndexForDoc(exhibits, doc.id);
              if (target < 0) return null;
              return (
                <button
                  type="button"
                  className={styles.showMe}
                  onClick={() => {
                    go(target);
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

      {!askOpen && (
        <section ref={caption} className={styles.caption} aria-labelledby="exhibit-title">
          <p className={`eyebrow ${styles.captionEyebrow}`}>{exhibit.eyebrow}</p>
          <div key={exhibit.id} className={styles.captionBody} aria-live="polite">
            <h1 id="exhibit-title" className={styles.title}>
              {exhibit.title}
            </h1>
            <p className={styles.subtitle}>{exhibit.subtitle}</p>
            {more && (
              <div id="exhibit-more" className={styles.more}>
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
              </div>
            )}
          </div>
          <div className={styles.actions}>
            {exhibit.kind === "intro" && (
              <>
                <button type="button" className="button primary" onClick={() => openTab("work")}>
                  Work
                </button>
                <button type="button" className="button" onClick={() => openTab("projects")}>
                  Projects
                </button>
              </>
            )}
            {exhibit.kind === "ai" && (
              <button type="button" className="button primary" onClick={() => setAskOpen(true)}>
                Ask a question
              </button>
            )}
            {(exhibit.kind === "project" || exhibit.kind === "work") && (
              <button
                type="button"
                className={styles.moreButton}
                aria-pressed={closerAt === index}
                onClick={() => select(index)}
              >
                {closerAt === index ? "Step back" : "Step closer"}
              </button>
            )}
            <button
              type="button"
              className={styles.moreButton}
              aria-expanded={more}
              aria-controls="exhibit-more"
              onClick={() => setMore((open) => !open)}
            >
              {more ? "Less" : "More"}
            </button>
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
          <nav className={styles.steps} aria-label="Exhibits">
            <button
              type="button"
              className={styles.step}
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label={prevRoom ? `Previous: ${prevRoom}` : "Previous"}
            >
              ←{prevRoom && <span className={styles.stepRoom}> {prevRoom}</span>}
            </button>
            {place.of > 1 && (
              <span className={styles.count}>
                {place.at} of {place.of}
              </span>
            )}
            <button
              type="button"
              className={styles.step}
              onClick={() => go(index + 1)}
              disabled={index === last}
              aria-label={nextRoom ? `Next: ${nextRoom}` : "Next"}
            >
              {nextRoom && <span className={styles.stepRoom}>{nextRoom} </span>}→
            </button>
          </nav>
        </section>
      )}
    </div>
  );
}
