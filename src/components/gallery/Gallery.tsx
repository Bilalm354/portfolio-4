"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import Ask from "@/components/Ask";
import { buildGallery, type Exhibit, exhibitIndexForDoc, transitionBetween } from "@/lib/gallery/exhibits";
import { assessSupport, readDevice } from "@/lib/gallery/support";
import styles from "./Gallery.module.css";

const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Opening the gallery…</p>,
});

const { rooms, exhibits } = buildGallery();
const TRY_ANYWAY = "gallery:try-anyway";
/** When the camera jumps, in ms after the fade starts: just after the 220 ms CSS fade-out ends. */
const FADE_MS = 250;

const listed = (room: Exhibit["room"]) =>
  exhibits.flatMap((exhibit, index) => (exhibit.room === room && exhibit.kind !== "intro" ? [{ exhibit, index }] : []));
const projectStops = listed("projects");
const workStops = listed("work");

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
  const [menuOpen, setMenuOpen] = useState(false);
  // What the camera shows. It trails `index` while the screen fades out for a jump.
  const [view, setView] = useState({ index: 0, instant: true });
  const [veiled, setVeiled] = useState(false);
  // Interacting with the exhibit you are at: stepping closer, and its object's little show.
  const [closerAt, setCloserAt] = useState<number | null>(null);
  const [poke, setPoke] = useState({ index: -1, n: 0 });
  const exhibit = exhibits[index];
  const last = exhibits.length - 1;

  const go = useCallback(
    (next: number) => {
      setIndex(Math.max(0, Math.min(last, next)));
      setCloserAt(null);
    },
    [last],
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
    (room: Exhibit["room"]) => {
      if (exhibit.room === room) go(0);
      else go((room === "projects" ? projectStops : workStops)[0].index);
    },
    [exhibit.room, go],
  );

  const jump = useCallback(
    (i: number) => {
      go(i);
      setMenuOpen(false);
    },
    [go],
  );

  // Walk to the next stop, so you see where you have moved; fade out and jump only for very long trips.
  const fadeStart = useRef<number | null>(null);
  useEffect(() => {
    if (index === view.index) return;
    const walk = transitionBetween(rooms, exhibits[view.index], exhibits[index]) === "walk";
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
    }, 80);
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

  const closer = closerAt === view.index;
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
        />
      </div>
      <div className={styles.veil} data-on={veiled || undefined} aria-hidden />

      <nav className={styles.rails} aria-label="Go to an exhibit">
        <StopList title="Projects" stops={projectStops} index={index} onGo={jump} className={styles.railLeft} />
        <StopList title="Work" stops={workStops} index={index} onGo={jump} className={styles.railRight} />
      </nav>

      <header className={styles.top}>
        <Link href="/" className={styles.back}>
          ← Regular site
        </Link>
        <div className={styles.topActions}>
          <button
            type="button"
            className={`button ${styles.menuButton}`}
            aria-expanded={menuOpen}
            aria-controls="gallery-menu"
            onClick={() => {
              setMenuOpen((open) => !open);
              setAskOpen(false);
            }}
          >
            {menuOpen ? "Close" : "Go to"}
          </button>
          <button
            type="button"
            className={`button ${askOpen ? "" : "primary"}`}
            aria-expanded={askOpen}
            aria-controls="gallery-ask"
            onClick={() => {
              setAskOpen((open) => !open);
              setMenuOpen(false);
            }}
          >
            {askOpen ? "Close" : "Ask"}
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav id="gallery-menu" className={styles.menu} aria-label="Go to an exhibit">
          <button type="button" className={styles.stop} aria-current={index === 0 || undefined} onClick={() => jump(0)}>
            Lobby
          </button>
          <StopList title="Projects" stops={projectStops} index={index} onGo={jump} />
          <StopList title="Work" stops={workStops} index={index} onGo={jump} />
        </nav>
      )}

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

      <section key={exhibit.id} className={styles.card} aria-live="polite" aria-labelledby="exhibit-title">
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
        {(exhibit.kind === "project" || exhibit.kind === "work") && (
          <p className={styles.hint}>
            {closerAt === index
              ? "Click it again to step back."
              : exhibit.kind === "work"
                ? "Click it to step closer and set it moving."
                : "Click it to step closer."}
          </p>
        )}
        <div className={styles.cardActions}>
          {exhibit.kind === "intro" && (
            <>
              <button type="button" className="button primary" onClick={() => jump(projectStops[0].index)}>
                Projects
              </button>
              <button type="button" className="button" onClick={() => jump(workStops[0].index)}>
                Work
              </button>
            </>
          )}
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

function StopList({
  title,
  stops,
  index,
  onGo,
  className = "",
}: {
  title: string;
  stops: { exhibit: Exhibit; index: number }[];
  index: number;
  onGo: (index: number) => void;
  className?: string;
}) {
  const here = stops.some((s) => s.index === index);
  return (
    <div className={`${styles.list} ${className}`}>
      <button type="button" className={styles.listTitle} data-here={here || undefined} onClick={() => onGo(stops[0].index)}>
        {title}
      </button>
      <ol>
        {stops.map(({ exhibit, index: i }) => (
          <li key={exhibit.id}>
            <button
              type="button"
              className={styles.stop}
              aria-current={i === index ? "location" : undefined}
              onClick={() => onGo(i)}
            >
              {exhibit.title}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
