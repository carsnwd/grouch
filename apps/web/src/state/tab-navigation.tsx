import {
  type CategoryId,
  PredictionService,
  type TargetId,
} from "@grouch/core";
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import { useService } from "../di/ServicesProvider";
import type { TabId } from "../tabs";

type PredictionSelection = Readonly<{
  targetId: TargetId;
  categoryId: CategoryId;
}>;

type NavigationState = {
  tab: TabId;
  predictionSelection: PredictionSelection;
};

const TabNavigationContext = createContext<
  | (NavigationState & {
      go: (tab: TabId) => void;
      selectPrediction: (targetId: TargetId, categoryId: string) => void;
      openPrediction: (targetId: TargetId, categoryId: CategoryId) => void;
    })
  | null
>(null);

export function TabNavigationProvider({ children }: { children: ReactNode }) {
  const prediction = useService(PredictionService);
  const [state, setState] = useState<NavigationState>(() => ({
    tab: "dash",
    predictionSelection: {
      targetId: "oscars",
      categoryId: prediction.getTarget("oscars").cats[0].id,
    },
  }));
  const navigation = useMemo(() => {
    function resolveSelection(
      targetId: TargetId,
      categoryId: string,
    ): PredictionSelection {
      const { cats } = prediction.getTarget(targetId);
      return {
        targetId,
        categoryId: (cats.find((cat) => cat.id === categoryId) ?? cats[0]).id,
      };
    }
    return {
      ...state,
      go: (tab: TabId) =>
        setState((current) =>
          current.tab === tab ? current : { ...current, tab },
        ),
      selectPrediction: (targetId: TargetId, categoryId: string) =>
        setState((current) => ({
          ...current,
          predictionSelection: resolveSelection(targetId, categoryId),
        })),
      openPrediction: (targetId: TargetId, categoryId: CategoryId) => {
        setState({
          tab: "pred",
          predictionSelection: resolveSelection(targetId, categoryId),
        });
        window.scrollTo(0, 0);
      },
    };
  }, [prediction, state]);
  return (
    <TabNavigationContext.Provider value={navigation}>
      {children}
    </TabNavigationContext.Provider>
  );
}

export function useTabNavigation() {
  const navigation = useContext(TabNavigationContext);
  if (!navigation)
    throw new Error(
      "useTabNavigation must be used within TabNavigationProvider.",
    );
  return navigation;
}
