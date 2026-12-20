import { Classes, Tab, Tabs } from "@blueprintjs/core";
import { AppNavbar } from "./AppNavbar";
import {
  TabNavigationProvider,
  useTabNavigation,
} from "./state/tab-navigation";
import { tabs } from "./tabs";

export default function App() {
  return (
    <TabNavigationProvider>
      <AppShell />
    </TabNavigationProvider>
  );
}

function AppShell() {
  const { tab, go } = useTabNavigation();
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
