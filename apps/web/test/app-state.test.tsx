import { createServices } from "@grouch/core";
import seasonData from "virtual:season-data";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  type AppState,
  AppStateProvider,
  useAppState,
} from "../src/state/app-state";

const { results: resultsService } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
});

const fakeState = (overrides: Partial<AppState> = {}): AppState => ({
  results: [],
  settings: { weights: {}, nomValue: 0.7, crossBlend: true },
  scenario: [],
  addScenario: () => {},
  removeScenario: () => {},
  clearScenario: () => {},
  setWeight: () => {},
  resetWeights: () => {},
  setNomValue: () => {},
  setCross: () => {},
  ...overrides,
});

function ResultsCount() {
  const state = useAppState();
  return <span>{state.results.length}</span>;
}

function MissingProviderConsumer() {
  useAppState();
  return null;
}

describe("AppStateProvider/useAppState", () => {
  it("renders the context value into consumer markup", () => {
    const state = fakeState({
      results: [
        {
          event: "nyfcc.winners",
          cat: "picture",
          type: "win",
          film: "odyssey",
        },
        {
          event: "lafca.winners",
          cat: "picture",
          type: "win",
          film: "odyssey",
        },
        { event: "nbr.winners", cat: "list", type: "list", film: "odyssey" },
      ].map((row) => resultsService.parse(row)),
    });
    expect(
      renderToStaticMarkup(
        <AppStateProvider value={state}>
          <ResultsCount />
        </AppStateProvider>,
      ),
    ).toBe("<span>3</span>");
  });

  it("explains when the provider is missing", () => {
    expect(() => renderToStaticMarkup(<MissingProviderConsumer />)).toThrow(
      "useAppState must be used within AppStateProvider.",
    );
  });
});
