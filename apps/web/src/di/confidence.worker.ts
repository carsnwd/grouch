/// <reference lib="webworker" />
import {
  type CategoryId,
  createServices,
  type PredictionService,
} from "@grouch/core";
import type {
  ConfidenceRequest,
  ConfidenceResponse,
} from "./confidence-source";

declare const self: DedicatedWorkerGlobalScope;

let prediction: PredictionService | undefined;

self.onmessage = ({ data }: MessageEvent<ConfidenceRequest>) => {
  if ("data" in data) {
    prediction = createServices({
      data: data.data,
      clock: { today: () => "" },
      store: { get: () => null, set: () => {} },
    }).prediction;
    return;
  }
  const { id, target, categories, results, settings } = data;
  try {
    if (!prediction) throw new Error("confidence worker not initialized");
    const service = prediction;
    const wanted = new Set<CategoryId>(categories);
    const cats = service
      .getTarget(target)
      .cats.filter((cat) => wanted.has(cat.id));
    const batch = new Map(
      cats.map((cat) => [
        cat.id,
        service.confidence(target, cat, results, settings),
      ]),
    );
    self.postMessage({ id, batch } satisfies ConfidenceResponse);
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : String(error),
    } satisfies ConfidenceResponse);
  }
};
