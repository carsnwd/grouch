import { BodiesPage } from "./pages/bodies/BodiesPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { FestivalsPage } from "./pages/festivals/FestivalsPage";
import { FilmsPage } from "./pages/films/FilmsPage";
import { MethodPage } from "./pages/method/MethodPage";
import { PredictionsPage } from "./pages/predictions/PredictionsPage";
import { WhatIfPage } from "./pages/what-if/WhatIfPage";

/** The app's tabs: the tab bar, page routing and the mobile menu all render
 *  from this list. */
export const tabs = [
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

export type TabId = (typeof tabs)[number]["id"];
