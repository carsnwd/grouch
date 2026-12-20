import { type Settings, SettingsService } from "@grouch/core";
import { useSyncExternalStore } from "react";
import { useService } from "./ServicesProvider";

export function useSettings(): Settings {
  const settings = useService(SettingsService);
  return useSyncExternalStore(
    settings.subscribe,
    settings.getSnapshot,
    settings.getSnapshot,
  );
}
