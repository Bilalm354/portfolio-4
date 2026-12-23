"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { AskDoc } from "@/lib/ask/docs";
import { type AskIndex, centre, type Hit, MIN_SCORE, rankByKeywords, rankHybrid } from "@/lib/ask/rank";
import type { WorkerResponse } from "@/lib/ask/embed.worker";
import { ASK_SUGGESTIONS } from "@/lib/ask/suggestions";
import styles from "./Ask.module.css";

type Status =
  | { kind: "idle" }
  | { kind: "keywords"; downloading?: { loaded: number; total: number } }
  | { kind: "semantic"; ms: number }
  | { kind: "fallback"; reason: string };

interface AskProps {
  /** Extra control shown beside each answer, e.g. the gallery's "Show me". */
  action?: (doc: AskDoc) => ReactNode;
  /** Optional input placeholder override for tighter containers such as the gallery drawer. */
  placeholder?: string;
}

export default function Ask({ action, placeholder = "Ask about work, skills…" }: AskProps = {}) {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const indexRef = useRef<Promise<AskIndex> | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const latestId = useRef(0);
  const pendingQuestion = useRef(new Map<number, string>());

  const loadIndex = useCallback(() => {
    indexRef.current ??= fetch("/ask/index.json").then((res) => {
      if (!res.ok) throw new Error(`index ${res.status}`);
      return res.json() as Promise<AskIndex>;
    });
    return indexRef.current;
  }, []);

  const getWorker = useCallback(() => {
    if (workerRef.current || typeof Worker === "undefined") return workerRef.current;
    const worker = new Worker(new URL("../lib/ask/embed.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === "progress") {
        setStatus((s) => (s.kind === "keywords" ? { kind: "keywords", downloading: message } : s));
      } else if (message.type === "vector") {
        const question = pendingQuestion.current.get(message.id);
        pendingQuestion.current.delete(message.id);
        if (message.id !== latestId.current || question === undefined) return;
        const index = await loadIndex();
        setHits(rankHybrid(question, centre(message.vector, index.mean), index.docs, 3));
        setStatus({ kind: "semantic", ms: message.ms });
      } else if (message.type === "error") {
        setStatus({ kind: "fallback", reason: "The on-device model couldn't start here, so these are keyword matches." });
      }
    };
    worker.onerror = () =>
      setStatus({ kind: "fallback", reason: "The on-device model couldn't start here, so these are keyword matches." });
    workerRef.current = worker;
    return worker;
  }, [loadIndex]);

  useEffect(() => () => workerRef.current?.terminate(), []);

  /** Start downloading the index and model once the visitor starts typing a question. */
  const warm = useCallback(() => {
    loadIndex().catch(() => {});
    getWorker()?.postMessage({ type: "warm" });
  }, [getWorker, loadIndex]);

  const clearResults = useCallback(() => {
    latestId.current++;
    pendingQuestion.current.clear();
    setAsked("");
    setHits([]);
    setStatus({ kind: "idle" });
  }, []);

  const reset = useCallback(() => {
    setQuery("");
    clearResults();
  }, [clearResults]);

  const ask = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      setQuery(trimmed);
      setAsked(trimmed);
      const id = ++latestId.current;

      let index: AskIndex;
      try {
        index = await loadIndex();
      } catch {
        setHits([]);
        setStatus({ kind: "fallback", reason: "Search isn't available right now." });
        return;
      }
      // Instant answer from keywords, replaced by the semantic answer when the model is ready.
      setHits(rankByKeywords(trimmed, index.docs, 3));
      setStatus({ kind: "keywords" });

      const worker = getWorker();
      if (!worker) {
        setStatus({ kind: "fallback", reason: "This browser can't run the on-device model, so these are keyword matches." });
        return;
      }
      pendingQuestion.current.set(id, trimmed);
      worker.postMessage({ id, text: trimmed });
    },
    [getWorker, loadIndex],
  );

  const confident = hits.filter((hit) => status.kind !== "semantic" || hit.score >= MIN_SCORE);

  return (
    <div className={styles.ask}>
      <form
        className={styles.form}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          ask(query);
        }}
      >
        <label htmlFor="ask-input" className={styles.label}>
          Ask about my work
        </label>
        <div className={styles.row}>
          <input
            id="ask-input"
            className={styles.input}
            type="search"
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={200}
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              if (next.trim()) warm();
              else clearResults();
            }}
          />
          <button className={`button primary ${styles.submit}`} type="submit">
            Ask
          </button>
        </div>
        <ul className={styles.suggestions} aria-label="Example questions">
          {ASK_SUGGESTIONS.map((suggestion) => (
            <li key={suggestion}>
              <button type="button" className={styles.chip} onClick={() => ask(suggestion)}>
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      </form>

      <div aria-live="polite" className={styles.results}>
        {asked && (
          <>
            {confident.length > 0 ? (
              <ol className={styles.hits}>
                {confident.map(({ doc }) => (
                  <li key={doc.id} className={styles.hit}>
                    <p className={styles.source}>
                      {doc.source} · {doc.title}
                    </p>
                    <p>{doc.text}</p>
                    <p className={styles.actions}>
                      {action?.(doc)}
                      <Link href={doc.href} className={styles.more}>
                        Read more →
                      </Link>
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              status.kind !== "keywords" && (
                <p className="muted">
                  I couldn&apos;t find that on this site. <Link href="/#contact">Email me</Link> and I&apos;ll answer it myself.
                </p>
              )
            )}
            <p className={styles.status}>
              <StatusLine status={status} /> <Link href="/how-it-works">How this works</Link>
              {" · "}
              <button type="button" className={styles.clear} onClick={reset}>
                Clear
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function StatusLine({ status }: { status: Status }) {
  switch (status.kind) {
    case "keywords": {
      const d = status.downloading;
      return d && d.loaded < d.total ? (
        <>
          Quick keyword match. Downloading the on-device model ({Math.round(d.loaded / 1e6)} of{" "}
          {Math.round(d.total / 1e6)} MB, only once)…
        </>
      ) : (
        <>Quick keyword match. Thinking on your device…</>
      );
    }
    case "semantic":
      return <>Answered by a small AI model running on your device in {status.ms} ms. Nothing was sent to a server.</>;
    case "fallback":
      return <>{status.reason}</>;
    default:
      return null;
  }
}
