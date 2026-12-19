import type { Services } from "@grouch/core";
import { createContext, type ReactNode, useContext, useMemo } from "react";

type ServiceToken<T> = abstract new (...args: never[]) => T;
const ServiceContext = createContext<ReadonlyMap<object, unknown> | null>(null);

export function ServicesProvider({
  services,
  children,
}: {
  services: Services;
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
      {children}
    </ServiceContext.Provider>
  );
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
