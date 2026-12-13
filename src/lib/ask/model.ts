/**
 * The sentence-embedding model used at build time and in the browser (they must match).
 * Chosen by scripts/compare-models.mts: same 23 MB as all-MiniLM-L6-v2, better on the evals.
 */
export const ASK_MODEL = "Snowflake/snowflake-arctic-embed-xs";

/** arctic-embed uses the [CLS] token as the sentence vector. */
export const ASK_POOLING = "cls" as const;

/** arctic-embed is trained with this prefix on queries (not on passages). */
export const ASK_QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

/** Files the browser needs, copied into /public/models at build time. */
export const ASK_MODEL_FILES = ["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"];
