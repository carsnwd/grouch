import { type Result, ScenarioService } from "@grouch/core";
import { useSyncExternalStore } from "react";
import { useService } from "./ServicesProvider";

export function useScenario(): readonly Result[] {
  const scenario = useService(ScenarioService);
  return useSyncExternalStore(
    scenario.subscribe,
    scenario.getSnapshot,
    scenario.getSnapshot,
  );
}

export function useEffectiveResults(): readonly Result[] {
  const scenario = useService(ScenarioService);
  return useSyncExternalStore(
    scenario.subscribe,
    scenario.effectiveResults,
    scenario.effectiveResults,
  );
}
