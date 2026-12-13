/**
 * Compares candidate embedding models on the Ask eval set (not part of the build).
 * Run: npx tsx scripts/compare-models.ts
 */
import { env, pipeline } from "@huggingface/transformers";
import { buildDocs, embeddingText } from "../src/lib/ask/docs";
import { evalCases } from "../src/lib/ask/evals";
import { type IndexedDoc, rankHybrid } from "../src/lib/ask/rank";

env.cacheDir = ".cache/models";

const candidates = [
  { id: "Xenova/all-MiniLM-L6-v2", pooling: "mean", queryPrefix: "" },
  { id: "Xenova/bge-small-en-v1.5", pooling: "cls", queryPrefix: "Represent this sentence for searching relevant passages: " },
  { id: "Snowflake/snowflake-arctic-embed-xs", pooling: "cls", queryPrefix: "Represent this sentence for searching relevant passages: " },
  { id: "Xenova/e5-small-v2", pooling: "mean", queryPrefix: "query: ", docPrefix: "passage: " },
] as const;

const docs = buildDocs();
for (const c of candidates) {
  try {
    const started = performance.now();
    const p = await pipeline("feature-extraction", c.id, { dtype: "q8" });
    const embed = async (texts: string[]) =>
      (await p(texts, { pooling: c.pooling, normalize: true })).tolist() as number[][];
    const docPrefix = "docPrefix" in c ? c.docPrefix : "";
    const dv = await embed(docs.map((d) => docPrefix + embeddingText(d)));
    const indexed: IndexedDoc[] = docs.map((d, i) => ({ ...d, vector: dv[i] }));
    const qv = await embed(evalCases.map((e) => c.queryPrefix + e.question));
    let h1 = 0, h3 = 0, topScore = 0;
    evalCases.forEach((e, i) => {
      const hits = rankHybrid(e.question, qv[i], indexed, 3);
      const ok = (k: number) => hits.slice(0, k).some((h) => e.expect.some((x) => h.doc.id.startsWith(x)));
      if (ok(1)) h1++;
      if (ok(3)) h3++;
      topScore += hits[0].score;
    });
    const n = evalCases.length;
    console.log(`${c.id.padEnd(40)} hit@1 ${(h1 / n).toFixed(2)}  hit@3 ${(h3 / n).toFixed(2)}  mean top score ${(topScore / n).toFixed(2)}  ${((performance.now() - started) / 1000).toFixed(1)}s`);
  } catch (error) {
    console.log(`${c.id}: failed (${error instanceof Error ? error.message.slice(0, 120) : error})`);
  }
}
