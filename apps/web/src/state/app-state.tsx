import type { BodyId, Result, Settings } from "@grouch/core";
import { createContext, useContext } from "react";

export interface AppState {
  results: readonly Result[];
  settings: Settings;
  scenario: readonly Result[];
  go: (tab: string) => void;
  addScenario: (r: Result) => void;
  removeScenario: (i: number) => void;
  clearScenario: () => void;
  setWeight: (id: BodyId, w: number) => void;
  resetWeights: () => void;
  setNomValue: (v: number) => void;
  setCross: (b: boolean) => void;
}

const AppStateContext = createContext<AppState | null>(null);
export const AppStateProvider = AppStateContext.Provider;

export function useAppState(): AppState {
  const state = useContext(AppStateContext);
  if (!state)
    throw new Error("useAppState must be used within AppStateProvider.");
  return state;
}
