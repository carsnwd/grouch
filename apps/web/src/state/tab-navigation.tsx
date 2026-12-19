import { createContext, useContext } from "react";

const TabNavigationContext = createContext<((tab: string) => void) | null>(
  null,
);
export const TabNavigationProvider = TabNavigationContext.Provider;

export function useTabNavigation() {
  const go = useContext(TabNavigationContext);
  if (!go)
    throw new Error(
      "useTabNavigation must be used within TabNavigationProvider.",
    );
  return go;
}
