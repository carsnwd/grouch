import {
  CalendarService,
  CatalogService,
  createServices,
  type KeyValueStore,
  PredictionService,
  ResultsService,
  SettingsService,
} from "@grouch/core";
import seasonData from "virtual:season-data";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { ServicesProvider, useService } from "../src/di/ServicesProvider";
import { useSettings } from "../src/di/use-settings";
import { unavailableStore } from "./fixture";

const odyssey = seasonData.films.find((f) => f.title === "The Odyssey");
if (!odyssey) throw new Error("season fixture missing The Odyssey");
const odysseyId = odyssey.id;

const clock = { today: () => "2026-12-19" };

let resolvedCatalog: CatalogService | undefined;
let resolvedResults: ResultsService | undefined;
let resolvedPrediction: PredictionService | undefined;
let resolvedCalendar: CalendarService | undefined;
let resolvedSettings: SettingsService | undefined;

function FilmConsumer() {
  const catalog = useService(CatalogService);
  expectTypeOf(catalog).toEqualTypeOf<CatalogService>();
  resolvedCatalog = catalog;
  resolvedResults = useService(ResultsService);
  resolvedPrediction = useService(PredictionService);
  resolvedCalendar = useService(CalendarService);
  resolvedSettings = useService(SettingsService);
  return <span>{catalog.getFilm(odysseyId)?.title}</span>;
}

function NomValueConsumer() {
  const settings = useSettings();
  return <span>{settings.nomValue}</span>;
}

const UnregisteredCatalog = class CatalogService {};
function UnregisteredConsumer() {
  useService(UnregisteredCatalog);
  return null;
}

function MissingProviderConsumer() {
  useService(CatalogService);
  return null;
}

describe("ServicesProvider/useService", () => {
  it("resolves the supplied service and infers its type from the class", () => {
    const services = createServices({
      data: seasonData,
      clock,
      store: unavailableStore,
    });
    expect(
      renderToStaticMarkup(
        <ServicesProvider services={services}>
          <FilmConsumer />
        </ServicesProvider>,
      ),
    ).toBe("<span>The Odyssey</span>");
    expect(resolvedCatalog).toBe(services.catalog);
    expect(resolvedResults).toBe(services.results);
    expect(resolvedPrediction).toBe(services.prediction);
    expect(resolvedCalendar).toBe(services.calendar);
    expect(resolvedSettings).toBe(services.settings);
  });

  it("serves persisted settings through useSettings", () => {
    const values = new Map<string, string>([
      ["grouch-v1", JSON.stringify({ version: 1, nomValue: 0.9 })],
    ]);
    const store: KeyValueStore = {
      get: (key) => values.get(key) ?? null,
      set: (key, value) => {
        values.set(key, value);
      },
    };
    const services = createServices({ data: seasonData, clock, store });
    expect(
      renderToStaticMarkup(
        <ServicesProvider services={services}>
          <NomValueConsumer />
        </ServicesProvider>,
      ),
    ).toBe("<span>0.9</span>");
  });

  it("rejects an unregistered class even when its name matches a registered class", () => {
    expect(() =>
      renderToStaticMarkup(
        <ServicesProvider
          services={createServices({
            data: seasonData,
            clock,
            store: unavailableStore,
          })}
        >
          <UnregisteredConsumer />
        </ServicesProvider>,
      ),
    ).toThrow("Service CatalogService is not registered in ServicesProvider.");
  });

  it("explains when the provider is missing", () => {
    expect(() => renderToStaticMarkup(<MissingProviderConsumer />)).toThrow(
      "useService(CatalogService) must be used within a ServicesProvider.",
    );
  });
});
