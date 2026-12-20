import type { Services } from "@grouch/core";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { ConfidenceSource } from "./confidence-source";

type ServiceToken<T> = abstract new (...args: never[]) => T;
const ServiceContext = createContext<ReadonlyMap<object, unknown> | null>(null);
const ConfidenceSourceContext = createContext<ConfidenceSource | undefined>(
  undefined,
);

export function ServicesProvider({
  services,
  confidenceSource,
  children,
}: {
  services: Services;
  confidenceSource?: ConfidenceSource;
  children: ReactNode;
}) {
  const registry = useMemo(() => {
    const entries = new Map<object, unknown>();
    for (const service of Object.values(services)) {
      entries.set(service.constructor, service);
    }
    return entries;
  }, [services]);
  return (
    <ServiceContext.Provider value={registry}>
      <ConfidenceSourceContext.Provider value={confidenceSource}>
        {children}
      </ConfidenceSourceContext.Provider>
    </ServiceContext.Provider>
  );
}

export function useConfidenceSource(): ConfidenceSource | undefined {
  return useContext(ConfidenceSourceContext);
}

export function useService<T>(token: ServiceToken<T>): T {
  const registry = useContext(ServiceContext);
  if (!registry) {
    throw new Error(
      `useService(${token.name}) must be used within a ServicesProvider.`,
    );
  }
  const service = registry.get(token);
  if (service === undefined) {
    throw new Error(
      `Service ${token.name} is not registered in ServicesProvider.`,
    );
  }
  return service as T;
}
