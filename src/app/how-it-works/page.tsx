import type { Metadata } from "next";
import Link from "next/link";
import { CENTRE_WEIGHT, KEYWORD_WEIGHT, MIN_SCORE } from "@/lib/ask/rank";
import { ASK_MODEL } from "@/lib/ask/model";
import styles from "./how.module.css";
// Written by scripts/build-ask.ts (`npm run ask`), which runs before `next build`.
import evalsJson from "../../../public/ask/evals.json";

export const metadata: Metadata = {
  title: "How this site works",
  description: "An AI search that runs on your device: no server, no API key, no cost, and evaluated in CI.",
};

interface Evals {
  builtAt: string;
  passages: number;
  questions: number;
  thresholds: { hitAt1: number; hitAt3: number };
  hybrid: { hitAt1: number; hitAt3: number };
  keywordsOnly: { hitAt1: number; hitAt3: number };
  declining: { offTopicQuestions: number; offTopicDeclined: number; answerableDeclined: number };
  misses: { question: string; top: string[] }[];
}

const evals: Evals | null = evalsJson;

/** From scripts/compare-models.mts, December 2026, on 33 eval questions with hybrid ranking. */
const MODEL_COMPARISON = [
  { model: "all-MiniLM-L6-v2", mb: 23, hitAt1: 0.7, hitAt3: 0.94 },
  { model: "bge-small-en-v1.5", mb: 34, hitAt1: 0.79, hitAt3: 0.91 },
  { model: "e5-small-v2", mb: 34, hitAt1: 0.73, hitAt3: 0.97 },
  { model: "snowflake-arctic-embed-xs", mb: 23, hitAt1: 0.85, hitAt3: 0.94, chosen: true },
];

const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function HowItWorks() {

  return (
    <article className={`container ${styles.page} fade-in`}>
      <header className={styles.header}>
        <p className="eyebrow">How this site works</p>
        <h1 className={styles.title}>An AI search that costs nothing to run</h1>
        <p className={styles.lead}>
          The “Ask” box on the home page answers questions about my work with a small AI model that runs in your
          browser. There is no server, no API key and no bill, so there is nothing to abuse, and your question never
          leaves your device.
        </p>
      </header>

      <section className={styles.block} aria-labelledby="flow-title">
        <h2 id="flow-title">The pipeline</h2>
        <div className={styles.pipeline} role="region" aria-label="Ask search pipeline">
          <div className={styles.lane}>
            <div className={styles.laneHead}>
              <h3>At build time</h3>
              <p className={styles.laneSub}>GitHub Actions / Vercel</p>
            </div>
            <ol className={styles.steps}>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">1</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Site content</p>
                  <p className={styles.stepText}>
                    Typed TypeScript split into ~{evals?.passages ?? 45} short passages.
                  </p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">2</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Embed passages</p>
                  <p className={styles.stepText}>
                    <code>{ASK_MODEL}</code> (8-bit, centred vectors).
                  </p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">3</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Write static assets</p>
                  <p className={styles.stepText}>
                    <code>/ask/index.json</code> plus self-hosted model and ONNX runtime.
                  </p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">4</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>CI eval gate</p>
                  <p className={styles.stepText}>
                    {evals?.questions ?? 38} questions scored; build fails below{" "}
                    {pct(evals?.thresholds.hitAt1 ?? 0.9)} top-1 or {pct(evals?.thresholds.hitAt3 ?? 0.94)} top-3.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className={styles.lane}>
            <div className={styles.laneHead}>
              <h3>In your browser</h3>
              <p className={styles.laneSub}>On your device, £0 server cost</p>
            </div>
            <ol className={styles.steps}>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">1</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Your question</p>
                  <p className={styles.stepText}>Stays in the browser, never sent to a server.</p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">2</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Instant keyword match</p>
                  <p className={styles.stepText}>Immediate results while the 23 MB model downloads once.</p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">3</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Web Worker embedding</p>
                  <p className={styles.stepText}>Same model running via ONNX Runtime WebAssembly.</p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">4</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Hybrid ranking</p>
                  <p className={styles.stepText}>
                    Cosine similarity + {KEYWORD_WEIGHT} × keyword overlap against <code>/ask/index.json</code>.
                  </p>
                </div>
              </li>
              <li className={styles.step}>
                <span className={styles.stepNum} aria-hidden="true">5</span>
                <div className={styles.stepBody}>
                  <p className={styles.stepTitle}>Top 3 cited passages</p>
                  <p className={styles.stepText}>
                    Each linked to its source section, or declines below {MIN_SCORE}.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="choices-title">
        <h2 id="choices-title">Decisions and trade-offs</h2>
        <dl className={styles.list}>
          <div>
            <dt>Retrieval, not generation</dt>
            <dd>
              Every answer is a real passage from this site with a link to its source, so it can&apos;t invent a
              job I never had. A generative model would read more naturally, but on a portfolio a wrong answer costs
              more than a stiff one.
            </dd>
          </div>
          <div>
            <dt>Hybrid ranking</dt>
            <dd>
              Embeddings understand that “event-driven” relates to “EventBridge”; keywords catch exact names that a
              small model blurs. The final score is cosine similarity plus {KEYWORD_WEIGHT} × the share of your words
              found in the passage. Below a similarity of {MIN_SCORE}, it says it doesn&apos;t know.
            </dd>
          </div>
          <div>
            <dt>Centred vectors</dt>
            <dd>
              A small model places all text close together, so broad passages like &ldquo;About me&rdquo; looked
              similar to almost every question. Taking {CENTRE_WEIGHT} of the average passage vector away from every
              vector lets the specific answer win. It lifted the right answer first from 75% to over 85%.
            </dd>
          </div>
          <div>
            <dt>Instant first, smart second</dt>
            <dd>
              The model is about 23 MB, downloaded once and cached by your browser. While it loads you get keyword
              matches straight away, and they are replaced by the semantic answer as soon as the model is ready. It
              runs in a Web Worker so the page never freezes.
            </dd>
          </div>
          <div>
            <dt>Self-hosted</dt>
            <dd>
              The model and the WebAssembly runtime are served from this domain, not a third-party CDN, so there are no
              extra trackers and no dependency on another site staying up.
            </dd>
          </div>
        </dl>
      </section>

      <section className={styles.block} aria-labelledby="model-title">
        <h2 id="model-title">Choosing the model</h2>
        <p className="muted">
          I started with the popular all-MiniLM-L6-v2, then compared four small embedding models on the same eval
          questions with <code>scripts/compare-models.mts</code>. Snowflake&apos;s arctic-embed-xs is the same size as
          MiniLM but puts the right passage first far more often.
        </p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Model (8-bit)</th>
                <th scope="col">Download</th>
                <th scope="col">Right first</th>
                <th scope="col">In top 3</th>
              </tr>
            </thead>
            <tbody>
              {MODEL_COMPARISON.map((row) => (
                <tr key={row.model}>
                  <th scope="row">
                    {row.model}
                    {row.chosen && " (used)"}
                  </th>
                  <td>{row.mb} MB</td>
                  <td>{pct(row.hitAt1)}</td>
                  <td>{pct(row.hitAt3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="evals-title">
        <h2 id="evals-title">Evaluation</h2>
        {evals ? (
          <>
            <p className="muted">
              {evals.questions} recruiter-style questions, each labelled with the passages that answer it, worded
              differently from the page so they test meaning rather than keywords. They run on every build; the build
              fails below {pct(evals.thresholds.hitAt1)} top-1 or {pct(evals.thresholds.hitAt3)} top-3.
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Right first</th>
                    <th scope="col">In top 3</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Keywords only</th>
                    <td>{pct(evals.keywordsOnly.hitAt1)}</td>
                    <td>{pct(evals.keywordsOnly.hitAt3)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Hybrid (what the site uses)</th>
                    <td>{pct(evals.hybrid.hitAt1)}</td>
                    <td>{pct(evals.hybrid.hitAt3)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="muted">
              Knowing when to say “I don&apos;t know” matters too. Of {evals.declining.offTopicQuestions} questions this
              site can&apos;t answer (“What&apos;s his favourite pizza?”), it declines{" "}
              {pct(evals.declining.offTopicDeclined)}; it wrongly declines {pct(evals.declining.answerableDeclined)} of
              the real ones. The threshold leans towards answering, because a recruiter&apos;s real question going
              unanswered costs more than an odd result for a joke one.
            </p>
            {evals.misses.length > 0 && (
              <div className={styles.misses}>
                <h3>Where it still gets it wrong</h3>
                <ul>
                  {evals.misses.map((miss) => (
                    <li key={miss.question}>“{miss.question}”</li>
                  ))}
                </ul>
              </div>
            )}
            <p className={styles.small}>Last evaluated {new Date(evals.builtAt).toUTCString().slice(5, 16)}.</p>
          </>
        ) : (
          <p className="muted">Eval results appear here after the next build.</p>
        )}
      </section>

      <section id="how-i-build" className={styles.block} aria-labelledby="how-i-build-title">
        <h2 id="how-i-build-title">How I build with agents</h2>
        <p className="muted">
          This site is built alongside coding agents. The goal is to move quickly without letting scope, quality or
          accuracy drift.
        </p>
        <dl className={styles.list}>
          <div>
            <dt>Written plans and guardrails</dt>
            <dd>
              <code>PLAN.md</code> and <code>AGENTS.md</code> set the rules up front: what the site is for, the £0
              running-cost limit, privacy boundaries (no phone numbers and no private names), and keeping every claim
              matched to the CV.
            </dd>
          </div>
          <div>
            <dt>Small stacked PRs and hand-off notes</dt>
            <dd>
              Larger changes are split into small, ordered pull requests with written hand-off prompts in{" "}
              <code>docs/</code> so each step stays easy to review and can start from a clean context window.
            </dd>
          </div>
          <div>
            <dt>CI as the safety net</dt>
            <dd>
              Every push and pull request runs ESLint, TypeScript, Vitest unit, content and 3D geometry tests, Ask
              retrieval evals with fail thresholds, Playwright responsive and accessibility checks, and Lighthouse CI in{" "}
              <code>.github/workflows/ci.yml</code>.
            </dd>
          </div>
          <div>
            <dt>Human decisions and review</dt>
            <dd>
              The agents handle much of the repetitive typing. Architecture choices, tone, visual review of desktop,
              mobile and 3D gallery screenshots, and pull request approval stay with me.
            </dd>
          </div>
        </dl>
        <p className={styles.proofLinks}>
          Proof in the repo:{" "}
          <a href="https://github.com/bilalm354/portfolio-4/blob/main/PLAN.md">PLAN.md</a> ·{" "}
          <a href="https://github.com/bilalm354/portfolio-4/blob/main/AGENTS.md">AGENTS.md</a> ·{" "}
          <a href="https://github.com/bilalm354/portfolio-4/blob/main/.github/workflows/ci.yml">
            .github/workflows/ci.yml
          </a>
        </p>
      </section>

      <p>
        <Link href="/">← Back to the home page</Link> ·{" "}
        <a href="https://github.com/bilalm354/portfolio-4/tree/main/src/lib/ask">Read the code</a>
      </p>
    </article>
  );
}
