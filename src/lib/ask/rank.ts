import type { AskDoc } from "./docs";

export interface IndexedDoc extends AskDoc {
  vector: number[];
}

export interface AskIndex {
  model: string;
  dims: number;
  builtAt: string;
  /** The mean passage vector before centring; questions are centred with it too. */
  mean: number[];
  docs: IndexedDoc[];
}

export interface Hit {
  doc: IndexedDoc;
  score: number;
}

const STOP_WORDS = new Set(
  "a an and are as at be by can did do does for from has have he his how i in is it its me my of on or so that the this to was what when where which who why will with you your".split(
    " ",
  ),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9+#.]+/g, " ")
    .split(" ")
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * How much of the mean passage vector to take away from every vector. Small embedding models put
 * all text in a narrow cone, so broad passages (like "About me") look close to every question.
 * Taking part of the shared direction away lets the specific passage win. Tuned on the evals.
 */
export const CENTRE_WEIGHT = 0.3;

export function meanVector(vectors: number[][]): number[] {
  return vectors[0].map((_, j) => vectors.reduce((sum, v) => sum + v[j], 0) / vectors.length);
}

/** Subtracts part of the mean and re-normalises, so the dot product is still the cosine. */
export function centre(vector: ArrayLike<number>, mean: ArrayLike<number>): number[] {
  const out = Array.from(vector, (x, j) => x - CENTRE_WEIGHT * mean[j]);
  const length = Math.hypot(...out) || 1;
  return out.map((x) => x / length);
}

/** Vectors in the index are L2-normalised, so the dot product is the cosine similarity. */
export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Fraction of the query's terms that appear in the passage (prefix and simple plural match). */
export function keywordScore(queryTokens: string[], doc: AskDoc): number {
  if (queryTokens.length === 0) return 0;
  const docTokens = tokenize(`${doc.source} ${doc.title} ${doc.text}`);
  let found = 0;
  for (const q of queryTokens) {
    const stem = q.length >= 4 && q.endsWith("s") ? q.slice(0, -1) : q;
    if (
      docTokens.some(
        (d) =>
          d === q ||
          (q.length >= 4 && (d.startsWith(q) || d === stem || (stem.length >= 4 && d.startsWith(stem)))),
      )
    )
      found++;
  }
  return found / queryTokens.length;
}

/** Light penalty on the hero bio directly above Ask, so specific passages win when both answer. */
export const INTRO_PENALTY = 0.08;

/** Instant ranking that needs no model: used while the model downloads, or if it can't run. */
export function rankByKeywords(query: string, docs: IndexedDoc[], k = 3): Hit[] {
  const tokens = tokenize(query);
  return docs
    .map((doc) => ({
      doc,
      score: keywordScore(tokens, doc) * (doc.id === "about-intro" ? 0.65 : 1),
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Semantic similarity, nudged by exact keyword matches (names like "EventBridge" matter). */
export const KEYWORD_WEIGHT = 0.25;

/** `queryVector` must already be centred with the index's mean (`centre`). */
export function rankHybrid(query: string, queryVector: ArrayLike<number>, docs: IndexedDoc[], k = 3): Hit[] {
  const tokens = tokenize(query);
  return docs
    .map((doc) => ({
      doc,
      score:
        cosine(queryVector, doc.vector) +
        KEYWORD_WEIGHT * keywordScore(tokens, doc) -
        (doc.id === "about-intro" ? INTRO_PENALTY : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/**
 * Below this hybrid score, the best match is probably unrelated to the question.
 * Tuned on the evals: at 0.36 no answerable question is declined, and most off-topic ones are.
 * Centring lowers every score, so this is lower than a raw cosine threshold would be.
 */
export const MIN_SCORE = 0.36;
