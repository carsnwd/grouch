import { createServices } from "@grouch/core";
import seasonData from "virtual:season-data";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  type AppState,
  AppStateProvider,
  useAppState,
} from "../src/state/app-state";
import { unavailableStore } from "./fixture";

const { results: resultsService } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-19" },
  store: unavailableStore,
});

const fakeState = (overrides: Partial<AppState> = {}): AppState => ({
  results: [],
  scenario: [],
  addScenario: () => {},
  removeScenario: () => {},
  clearScenario: () => {},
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
