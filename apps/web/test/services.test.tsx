import {
  CatalogService,
  createServices,
  PredictionService,
  prototypeCatalogData,
  ResultsService,
} from "@grouch/core";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { ServicesProvider, useService } from "../src/di/ServicesProvider";

const odyssey = prototypeCatalogData.films.find(
  (f) => f.title === "The Odyssey",
);
if (!odyssey) throw new Error("prototype fixture missing The Odyssey");
const odysseyId = odyssey.id;

let resolvedCatalog: CatalogService | undefined;
let resolvedResults: ResultsService | undefined;
let resolvedPrediction: PredictionService | undefined;

function FilmConsumer() {
  const catalog = useService(CatalogService);
  expectTypeOf(catalog).toEqualTypeOf<CatalogService>();
  resolvedCatalog = catalog;
  resolvedResults = useService(ResultsService);
  resolvedPrediction = useService(PredictionService);
  return <span>{catalog.getFilm(odysseyId)?.title}</span>;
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
    const services = createServices({ data: prototypeCatalogData });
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
  });

  it("rejects an unregistered class even when its name matches a registered class", () => {
    expect(() =>
      renderToStaticMarkup(
        <ServicesProvider
          services={createServices({ data: prototypeCatalogData })}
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
