import { Classes, Intent, Navbar, Tab, Tabs, Tag } from "@blueprintjs/core";
import {
  CatalogService,
  PredictionService,
  type Result,
  ResultsService,
  type Settings,
} from "@grouch/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useService } from "./di/ServicesProvider";
import { BodiesPage } from "./pages/bodies/BodiesPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { FestivalsPage } from "./pages/festivals/FestivalsPage";
import { FilmsPage } from "./pages/films/FilmsPage";
import { MethodPage } from "./pages/method/MethodPage";
import { PredictionsPage } from "./pages/predictions/PredictionsPage";
import { WhatIfPage } from "./pages/what-if/WhatIfPage";
import { GrouchWordmark } from "./shared/brand";
import { fmtDate } from "./shared/format";
import { type AppState, AppStateProvider } from "./state/app-state";
import { loadPersisted } from "./state/persistence";
import { TabNavigationProvider } from "./state/tab-navigation";

const LS_KEY = "awards-tracker-v1";
const DATA_THROUGH = "2026-12-19";

interface Persist {
  weights?: Readonly<Partial<Record<string, number>>>;
  nomValue?: number;
  crossBlend?: boolean;
  scenario?: unknown;
}
function load(): unknown {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}
function save(p: Persist) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

export default function App() {
  const prediction = useService(PredictionService);
  const resultsService = useService(ResultsService);
  const catalog = useService(CatalogService);
  const persisted = useMemo(load, []);
  const loaded = useMemo(
    () => loadPersisted(persisted, catalog, resultsService),
    [persisted, catalog, resultsService],
  );
  const [settings, setSettings] = useState<Settings>(() => {
    const d = prediction.defaultSettings();
    return {
      weights: { ...d.weights, ...loaded.weights },
      nomValue: loaded.nomValue ?? d.nomValue,
      crossBlend: loaded.crossBlend ?? d.crossBlend,
    };
  });
  const [scenario, setScenario] = useState<readonly Result[]>(
    () => loaded.scenario,
  );
  const [tab, setTab] = useState("dash");
  useEffect(() => save({ ...settings, scenario }), [settings, scenario]);
  const results = useMemo(
    () => [...resultsService.all, ...scenario],
    [resultsService, scenario],
  );

  const addScenario = useCallback(
    (r: Result) => {
      setScenario((s) => {
        // a winner/nominee lock replaces an earlier pick for the same event+category+contender
        const same = (x: Result) =>
          x.event === r.event &&
          x.cat === r.cat &&
          (r.type === "win"
            ? x.type === "win"
            : resultsService.keyOf(x.film, x.person) ===
              resultsService.keyOf(r.film, r.person));
        return [...s.filter((x) => !same(x)), r];
      });
    },
    [resultsService],
  );

  const state = useMemo<AppState>(
    () => ({
      results,
      settings,
      scenario,
      addScenario,
      removeScenario: (i) => setScenario((s) => s.filter((_, j) => j !== i)),
      clearScenario: () => setScenario([]),
      setWeight: (id, w) =>
        setSettings((s) => ({ ...s, weights: { ...s.weights, [id]: w } })),
      resetWeights: () =>
        setSettings((s) => ({
          ...s,
          weights: prediction.defaultSettings().weights,
        })),
      setNomValue: (v) => setSettings((s) => ({ ...s, nomValue: v })),
      setCross: (b) => setSettings((s) => ({ ...s, crossBlend: b })),
    }),
    [addScenario, results, settings, scenario, prediction],
  );

  return (
    <AppStateProvider value={state}>
      <div className={`${Classes.DARK} app`}>
        <Navbar className="nav">
          <Navbar.Group>
            <Navbar.Heading className="brand">
              <GrouchWordmark height={26} />
            </Navbar.Heading>
            <span className="brand-sub">
              Awards season 2026–27
              <span className="hide-sm">
                {" "}
                · data through {fmtDate(DATA_THROUGH)}
              </span>
            </span>
          </Navbar.Group>
          <Navbar.Group align="right">
            {scenario.length > 0 && (
              <Tag
                intent={Intent.WARNING}
                icon="lab-test"
                interactive
                onClick={() => setTab("whatif")}
              >
                {scenario.length} simulated
              </Tag>
            )}
          </Navbar.Group>
        </Navbar>
        <div className="tabbar">
          <Tabs
            id="main"
            selectedTabId={tab}
            onChange={(t) => setTab(String(t))}
            large
          >
            <Tab id="dash" title="Dashboard" icon="dashboard" />
            <Tab id="pred" title="Predictions" icon="predictive-analysis" />
            <Tab id="whatif" title="What-If" icon="lab-test" />
            <Tab id="bodies" title="Award Bodies" icon="office" />
            <Tab id="films" title="Films" icon="film" />
            <Tab id="fest" title="Festivals" icon="globe" />
            <Tab id="method" title="Method" icon="function" />
          </Tabs>
        </div>
        <TabNavigationProvider value={setTab}>
          {tab === "dash" && <DashboardPage />}
          {tab === "pred" && <PredictionsPage />}
          {tab === "whatif" && <WhatIfPage />}
          {tab === "bodies" && <BodiesPage />}
          {tab === "films" && <FilmsPage />}
          {tab === "fest" && <FestivalsPage />}
          {tab === "method" && <MethodPage />}
        </TabNavigationProvider>
        <footer className="muted small">
          Sources: Gotham, NYFCC, NBR, LAFCA, AFI, Critics Choice, Golden
          Globes, Spirit Awards, Chicago, WAFCA, BIFA and London Critics' Circle
          announcements; Academy shortlists (Dec 15); festival juries;
          AwardsWatch regional critics tally. Predictions are estimates. Grouch
          is an independent fan project.
        </footer>
      </div>
    </AppStateProvider>
  );
}
