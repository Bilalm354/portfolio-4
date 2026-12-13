/// <reference lib="webworker" />
/**
 * Runs the embedding model off the main thread, so typing and scrolling stay smooth.
 * The model and runtime are served from this site (copied into /public at build time),
 * and the browser caches them after the first question.
 */
import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { ASK_MODEL, ASK_POOLING, ASK_QUERY_PREFIX } from "./model";

export type WorkerRequest = { id: number; text: string };
export type WorkerResponse =
  | { type: "ready"; loadMs: number }
  | { type: "progress"; loaded: number; total: number }
  | { type: "vector"; id: number; vector: number[]; ms: number }
  | { type: "error"; message: string };

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = "/ort/";

const post = (message: WorkerResponse) => self.postMessage(message);

let extractor: Promise<FeatureExtractionPipeline> | null = null;

function load() {
  if (!extractor) {
    const started = performance.now();
    extractor = pipeline("feature-extraction", ASK_MODEL, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (event: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (event.status === "progress" && event.file?.endsWith(".onnx") && event.total) {
          post({ type: "progress", loaded: event.loaded ?? 0, total: event.total });
        }
      },
    }).then((pipe) => {
      post({ type: "ready", loadMs: Math.round(performance.now() - started) });
      return pipe;
    });
  }
  return extractor;
}

self.onmessage = async (event: MessageEvent<WorkerRequest | { type: "warm" }>) => {
  try {
    const pipe = await load();
    if ("text" in event.data) {
      const started = performance.now();
      const output = await pipe(ASK_QUERY_PREFIX + event.data.text, { pooling: ASK_POOLING, normalize: true });
      post({
        type: "vector",
        id: event.data.id,
        vector: Array.from(output.data as Float32Array),
        ms: Math.round(performance.now() - started),
      });
    }
  } catch (error) {
    extractor = null;
    post({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
