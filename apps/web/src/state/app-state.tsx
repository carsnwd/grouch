import { createContext, useContext } from "react";
import type { Result } from "../data";
import type { Settings } from "../engine";

export interface AppState {
  results: Result[];
  settings: Settings;
  scenario: Result[];
  go: (tab: string) => void;
  addScenario: (r: Result) => void;
  removeScenario: (i: number) => void;
  clearScenario: () => void;
  setWeight: (id: string, w: number) => void;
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
