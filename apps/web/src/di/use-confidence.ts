import {
  type CategoryId,
  type PredictionConfidence,
  PredictionService,
  type Result,
  type Settings,
  type TargetCat,
  type TargetId,
} from "@grouch/core";
import { useEffect, useMemo, useState } from "react";
import type { ConfidenceBatch } from "./confidence-source";
import { useConfidenceSource, useService } from "./ServicesProvider";

/** Stability batches run in the shared worker when one is injected; without
 *  it they are chunked across `setTimeout`s so rendering never blocks. The
 *  snapshot is tagged with the request token, so a render right after a
 *  dependency change sees `undefined` rather than one frame of stale data. */
export function useConfidence(
  target: TargetId,
  categories: readonly TargetCat[],
  results: readonly Result[],
  settings: Settings,
  enabled = true,
): ConfidenceBatch | undefined {
  const source = useConfidenceSource();
  const prediction = useService(PredictionService);
  const token = useMemo(
    () => ({}),
    [target, categories, results, settings, enabled, source, prediction],
  );
  const [snapshot, setSnapshot] = useState<{
    token: object;
    batch: ConfidenceBatch;
  }>();

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const publish = (batch: ConfidenceBatch) => {
      if (!cancelled) setSnapshot({ token, batch });
    };
    const runSync = () => {
      const batch = new Map<CategoryId, PredictionConfidence>();
      let i = 0;
      const step = () => {
        if (cancelled) return;
        if (i >= categories.length) {
          publish(batch);
          return;
        }
        const cat = categories[i++];
        batch.set(
          cat.id,
          prediction.confidence(target, cat, results, settings),
        );
        timer = setTimeout(step, 0);
      };
      timer = setTimeout(step, 0);
    };
    if (source) {
      source(
        target,
        categories.map((cat) => cat.id),
        results,
        settings,
      ).then(publish, () => {
        if (!cancelled) runSync();
      });
    } else {
      runSync();
    }
    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [
    source,
    prediction,
    token,
    categories,
    results,
    settings,
    target,
    enabled,
  ]);

  return snapshot?.token === token ? snapshot.batch : undefined;
}
