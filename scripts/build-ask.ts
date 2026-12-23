/**
 * Builds everything "Ask" needs, before `next build`:
 *  1. Embeds every passage of the site's content -> public/ask/index.json
 *  2. Runs the eval questions through the same ranking the browser uses -> public/ask/evals.json
 *     and fails the build if quality drops below the thresholds.
 *  3. Copies the model and the ONNX Runtime WebAssembly into public/, so visitors download
 *     them from this site rather than a third party.
 *
 * Run: npx tsx scripts/build-ask.ts
 */
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import { buildDocs, embeddingText } from "../src/lib/ask/docs";
import { EVAL_THRESHOLDS, evalCases, offTopicQuestions } from "../src/lib/ask/evals";
import {
  type AskIndex,
  centre,
  type Hit,
  type IndexedDoc,
  MIN_SCORE,
  meanVector,
  rankByKeywords,
  rankHybrid,
} from "../src/lib/ask/rank";
import { ASK_MODEL, ASK_MODEL_FILES, ASK_POOLING, ASK_QUERY_PREFIX } from "../src/lib/ask/model";
import { ASK_SUGGESTIONS } from "../src/lib/ask/suggestions";

const root = process.cwd();
const cacheDir = path.join(root, ".cache", "models");
const publicDir = path.join(root, "public");

env.cacheDir = cacheDir;

const round = (n: number) => Math.round(n * 1e4) / 1e4;

async function main() {
  const started = performance.now();
  const extractor = await pipeline("feature-extraction", ASK_MODEL, { dtype: "q8" });
  const embed = async (texts: string[]) => {
    const output = await extractor(texts, { pooling: ASK_POOLING, normalize: true });
    return output.tolist() as number[][];
  };

  // 1. Index
  const docs = buildDocs();
  const raw = await embed(docs.map(embeddingText));
  const mean = meanVector(raw).map(round);
  const indexed: IndexedDoc[] = docs.map((doc, i) => ({ ...doc, vector: centre(raw[i], mean).map(round) }));
  const index: AskIndex = {
    model: ASK_MODEL,
    dims: raw[0].length,
    builtAt: new Date().toISOString(),
    mean,
    docs: indexed,
  };
  await mkdir(path.join(publicDir, "ask"), { recursive: true });
  await writeFile(path.join(publicDir, "ask", "index.json"), JSON.stringify(index));

  // 2. Evals: the same functions the browser runs, on the same rounded vectors.
  const embedQuestions = async (questions: string[]) =>
    (await embed(questions.map((q) => ASK_QUERY_PREFIX + q))).map((v) => centre(v, mean));
  const questionVectors = await embedQuestions(evalCases.map((c) => c.question));
  const matches = (hits: Hit[], expect: string[], k: number) =>
    hits.slice(0, k).some((hit) => expect.some((prefix) => hit.doc.id.startsWith(prefix)));
  const score = (rank: (question: string, i: number) => Hit[]) => {
    const rows = evalCases.map((c, i) => {
      const hits = rank(c.question, i);
      return {
        question: c.question,
        hitAt1: matches(hits, c.expect, 1),
        hitAt3: matches(hits, c.expect, 3),
        top: hits.slice(0, 3).map((hit) => hit.doc.id),
      };
    });
    const rate = (key: "hitAt1" | "hitAt3") => round(rows.filter((r) => r[key]).length / rows.length);
    return { hitAt1: rate("hitAt1"), hitAt3: rate("hitAt3"), rows };
  };
  const hybrid = score((q, i) => rankHybrid(q, questionVectors[i], indexed, 3));
  const keywords = score((q) => rankByKeywords(q, indexed, 3));

  // Declining: off-topic questions should fall below MIN_SCORE, answerable ones should not.
  const offTopicVectors = await embedQuestions(offTopicQuestions);
  const topScore = (q: string, v: number[]) => rankHybrid(q, v, indexed, 1)[0]?.score ?? 0;
  const offTopicDeclined = round(
    offTopicQuestions.filter((q, i) => topScore(q, offTopicVectors[i]) < MIN_SCORE).length / offTopicQuestions.length,
  );
  const answerableDeclined = round(
    evalCases.filter((c, i) => topScore(c.question, questionVectors[i]) < MIN_SCORE).length / evalCases.length,
  );

  const evals = {
    model: ASK_MODEL,
    builtAt: index.builtAt,
    passages: indexed.length,
    questions: evalCases.length,
    thresholds: EVAL_THRESHOLDS,
    hybrid: { hitAt1: hybrid.hitAt1, hitAt3: hybrid.hitAt3 },
    keywordsOnly: { hitAt1: keywords.hitAt1, hitAt3: keywords.hitAt3 },
    declining: { offTopicQuestions: offTopicQuestions.length, offTopicDeclined, answerableDeclined },
    misses: hybrid.rows.filter((r) => !r.hitAt3).map(({ question, top }) => ({ question, top })),
    first: hybrid.rows.filter((r) => !r.hitAt1).map(({ question, top }) => ({ question, top })),
  };
  await writeFile(path.join(publicDir, "ask", "evals.json"), JSON.stringify(evals, null, 2));

  // 3. Self-host the model files and the runtime.
  const modelOut = path.join(publicDir, "models", ASK_MODEL);
  for (const file of ASK_MODEL_FILES) {
    await mkdir(path.dirname(path.join(modelOut, file)), { recursive: true });
    await copyFile(path.join(cacheDir, ASK_MODEL, file), path.join(modelOut, file));
  }
  const ortDist = path.join(root, "node_modules", "onnxruntime-web", "dist");
  await mkdir(path.join(publicDir, "ort"), { recursive: true });
  for (const file of ["ort-wasm-simd-threaded.asyncify.mjs", "ort-wasm-simd-threaded.asyncify.wasm"]) {
    await copyFile(path.join(ortDist, file), path.join(publicDir, "ort", file));
  }

  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`Ask: ${indexed.length} passages, ${evalCases.length} eval questions, ${seconds}s`);
  console.log(`  hybrid        hit@1 ${evals.hybrid.hitAt1}  hit@3 ${evals.hybrid.hitAt3}`);
  console.log(`  keywords only hit@1 ${evals.keywordsOnly.hitAt1}  hit@3 ${evals.keywordsOnly.hitAt3}`);
  console.log(`  declined: ${offTopicDeclined} of off-topic, ${answerableDeclined} of answerable`);
  // Verify suggestion chips return specific passages rather than repeating the hero bio above Ask.
  const suggestionVectors = await embedQuestions([...ASK_SUGGESTIONS]);
  const badSuggestions = ASK_SUGGESTIONS.map((q, i) => ({
    question: q,
    top: rankHybrid(q, suggestionVectors[i], indexed, 1)[0]?.doc.id,
  })).filter((row) => row.top === "about-intro");

  if (process.env.ASK_DEBUG) {
    for (const m of evals.first) console.log(`  not first: "${m.question}" -> ${m.top[0]}`);
    for (let i = 0; i < ASK_SUGGESTIONS.length; i++) {
      const q = ASK_SUGGESTIONS[i];
      const top = rankHybrid(q, suggestionVectors[i], indexed, 3).map((h) => h.doc.id);
      console.log(`  chip: "${q}" -> ${top.join(", ")}`);
    }
    const scores = (qs: string[], vs: number[][]) => qs.map((q, i) => round(topScore(q, vs[i]))).sort();
    console.log(`  top scores, answerable: ${scores(evalCases.map((c) => c.question), questionVectors).join(" ")}`);
    console.log(`  top scores, off-topic:  ${scores(offTopicQuestions, offTopicVectors).join(" ")}`);
  }
  for (const miss of evals.misses) console.log(`  miss: "${miss.question}" -> ${miss.top.join(", ")}`);

  if (badSuggestions.length > 0) {
    console.error(`Suggestion chips ranked about-intro first: ${JSON.stringify(badSuggestions)}`);
    process.exit(1);
  }
  if (evals.hybrid.hitAt1 < EVAL_THRESHOLDS.hitAt1 || evals.hybrid.hitAt3 < EVAL_THRESHOLDS.hitAt3) {
    console.error(`Ask evals are below the thresholds ${JSON.stringify(EVAL_THRESHOLDS)}.`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
