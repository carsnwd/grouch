import { Classes, Tab, Tabs } from "@blueprintjs/core";
import { AppNavbar } from "./AppNavbar";
import { BodiesPage } from "./pages/bodies/BodiesPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { FestivalsPage } from "./pages/festivals/FestivalsPage";
import { FilmsPage } from "./pages/films/FilmsPage";
import { MethodPage } from "./pages/method/MethodPage";
import { PredictionsPage } from "./pages/predictions/PredictionsPage";
import { WhatIfPage } from "./pages/what-if/WhatIfPage";
import {
  TabNavigationProvider,
  useTabNavigation,
} from "./state/tab-navigation";

export default function App() {
  return (
    <TabNavigationProvider>
      <AppShell />
    </TabNavigationProvider>
  );
}

function AppShell() {
  const { tab, go } = useTabNavigation();
  const tabs = [
    { id: "dash", title: "Dashboard", icon: "dashboard", Page: DashboardPage },
    {
      id: "pred",
      title: "Predictions",
      icon: "predictive-analysis",
      Page: PredictionsPage,
    },
    { id: "whatif", title: "What-If", icon: "lab-test", Page: WhatIfPage },
    { id: "bodies", title: "Award Bodies", icon: "office", Page: BodiesPage },
    { id: "films", title: "Films", icon: "film", Page: FilmsPage },
    { id: "fest", title: "Festivals", icon: "globe", Page: FestivalsPage },
    { id: "method", title: "Method", icon: "function", Page: MethodPage },
  ] as const;
  const Page = tabs.find(({ id }) => id === tab)?.Page;
  return (
    <div className={`${Classes.DARK} app`}>
      <AppNavbar />
      <div className="tabbar">
        <Tabs
          id="main"
          selectedTabId={tab}
          onChange={(id) => {
            const next = tabs.find((t) => t.id === id);
            if (next) go(next.id);
          }}
          large
        >
          {tabs.map(({ id, title, icon }) => (
            <Tab key={id} id={id} title={title} icon={icon} />
          ))}
        </Tabs>
      </div>
      {Page && <Page />}
      <footer className="muted small">
        Sources: Gotham, NYFCC, NBR, LAFCA, AFI, Critics Choice, Golden Globes,
        Spirit Awards, Chicago, WAFCA, BIFA and London Critics' Circle
        announcements; Academy shortlists (Dec 15); festival juries; AwardsWatch
        regional critics tally. Predictions are estimates. Grouch is an
        independent fan project.
      </footer>
    </div>
  );
}
