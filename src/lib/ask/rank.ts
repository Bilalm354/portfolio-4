import type { AskDoc } from "./docs";

export interface IndexedDoc extends AskDoc {
  vector: number[];
}

export interface AskIndex {
  model: string;
  dims: number;
  builtAt: string;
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

/** Vectors in the index are L2-normalised, so the dot product is the cosine similarity. */
export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Fraction of the query's terms that appear in the passage (prefix match, so "test" finds "tests"). */
export function keywordScore(queryTokens: string[], doc: AskDoc): number {
  if (queryTokens.length === 0) return 0;
  const docTokens = tokenize(`${doc.source} ${doc.title} ${doc.text}`);
  let found = 0;
  for (const q of queryTokens) {
    if (docTokens.some((d) => d === q || (q.length >= 4 && d.startsWith(q)))) found++;
  }
  return found / queryTokens.length;
}

/** Instant ranking that needs no model: used while the model downloads, or if it can't run. */
export function rankByKeywords(query: string, docs: IndexedDoc[], k = 3): Hit[] {
  const tokens = tokenize(query);
  return docs
    .map((doc) => ({ doc, score: keywordScore(tokens, doc) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Semantic similarity, nudged by exact keyword matches (names like "EventBridge" matter). */
export const KEYWORD_WEIGHT = 0.15;

export function rankHybrid(query: string, queryVector: ArrayLike<number>, docs: IndexedDoc[], k = 3): Hit[] {
  const tokens = tokenize(query);
  return docs
    .map((doc) => ({ doc, score: cosine(queryVector, doc.vector) + KEYWORD_WEIGHT * keywordScore(tokens, doc) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/**
 * Below this hybrid score, the best match is probably unrelated to the question.
 * Tuned on the evals: at 0.54 no answerable question is declined, and most off-topic ones are.
 */
export const MIN_SCORE = 0.54;
