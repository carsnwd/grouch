import type { CatalogService } from "../catalog";
import type { EventId } from "../data";

export interface Settings {
  readonly weights: Readonly<Partial<Record<EventId, number>>>;
  readonly nomValue: number;
  readonly crossBlend: boolean;
}

export const DEFAULT_NOM_VALUE = 0.35;

export function defaultSettings(catalog: CatalogService): Settings {
  return {
    weights: Object.fromEntries(catalog.events.map((e) => [e.id, e.weight])),
    nomValue: DEFAULT_NOM_VALUE,
    crossBlend: true,
  };
}
