import type {
  CategoryId,
  PredictionConfidence,
  Result,
  SeasonData,
  Settings,
  TargetId,
} from "@grouch/core";

/** Per-category stability analysis for one target, keyed by category id. */
export type ConfidenceBatch = ReadonlyMap<CategoryId, PredictionConfidence>;

/** Async confidence batch — resolved off the main thread when a worker is
 *  available, so synchronous point odds and coverage never block. */
export type ConfidenceSource = (
  target: TargetId,
  categories: readonly CategoryId[],
  results: readonly Result[],
  settings: Settings,
) => Promise<ConfidenceBatch>;

export type ConfidenceRequest =
  | { data: SeasonData }
  | {
      id: number;
      target: TargetId;
      categories: readonly CategoryId[];
      results: readonly Result[];
      settings: Settings;
    };

export type ConfidenceResponse =
  { id: number; batch: ConfidenceBatch } | { id: number; error: string };

/** Lazy shared worker client: the worker spins up on the first request and
 *  is reused after. A catastrophic worker error rejects every pending and
 *  future request so callers can fall back to synchronous work; a per-call
 *  failure only rejects that call's promise. */
export function createConfidenceSource(data: SeasonData): ConfidenceSource {
  let worker: Worker | undefined;
  let failed = false;
  let nextId = 0;
  const pending = new Map<
    number,
    { resolve: (batch: ConfidenceBatch) => void; reject: (e: Error) => void }
  >();

  const fail = (message: string) => {
    failed = true;
    worker?.terminate();
    worker = undefined;
    const error = new Error(message);
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  };

  const init = (): Worker | undefined => {
    if (failed) return undefined;
    if (!worker) {
      try {
        worker = new Worker(
          new URL("./confidence.worker.ts", import.meta.url),
          {
            type: "module",
          },
        );
      } catch {
        failed = true;
        return undefined;
      }
      worker.onmessage = ({
        data: response,
      }: MessageEvent<ConfidenceResponse>) => {
        const entry = pending.get(response.id);
        if (!entry) return;
        pending.delete(response.id);
        if ("error" in response) entry.reject(new Error(response.error));
        else entry.resolve(response.batch);
      };
      worker.onerror = (event) => {
        event.preventDefault();
        fail("confidence worker failed");
      };
      worker.onmessageerror = () =>
        fail("confidence worker response could not be read");
      try {
        worker.postMessage({ data } satisfies ConfidenceRequest);
      } catch {
        fail("confidence worker initialization could not be sent");
        return undefined;
      }
    }
    return worker;
  };

  return (target, categories, results, settings) =>
    new Promise<ConfidenceBatch>((resolve, reject) => {
      const w = init();
      if (!w) {
        reject(new Error("confidence worker unavailable"));
        return;
      }
      const id = nextId++;
      pending.set(id, { resolve, reject });
      try {
        w.postMessage({
          id,
          target,
          categories,
          results,
          settings,
        } satisfies ConfidenceRequest);
      } catch (error) {
        pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
}
