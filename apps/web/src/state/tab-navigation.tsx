import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import type { TabId } from "../tabs";

const TabNavigationContext = createContext<{
  tab: TabId;
  go: (tab: TabId) => void;
} | null>(null);

export function TabNavigationProvider({ children }: { children: ReactNode }) {
  const [tab, go] = useState<TabId>("dash");
  const navigation = useMemo(() => ({ tab, go }), [tab]);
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
