import { describe, expect, it } from "vitest";
import { createServices, DEFAULT_SNUB_VALUE } from "../src";
import type { Prediction, Result, TargetId } from "../src";
import { seasonData, unavailableStore } from "./season-fixture";

const { catalog, prediction, results } = createServices({
  data: seasonData,
  clock: { today: () => "2026-12-31" },
  store: unavailableStore,
});
const defaults = prediction.defaultSettings();

const predict = (
  id: TargetId,
  cat: string,
  rows: readonly Result[] = results.all,
  settings = defaults,
) => {
  const tc = prediction.getTarget(id).cats.find((c) => c.id === cat);
  if (!tc) throw new Error(`${id}.${cat} missing`);
  return prediction.predict(id, tc, rows, settings);
};
const snubs = (p: Prediction | undefined) =>
  p?.sources.filter((s) => s.type === "snub").map((s) => s.event as string);

describe("snubs", () => {
  const noSnubs = { ...defaults, snubValue: 0 };
  // Frozen to these two fields so later announcements don't move the test.
  const scoped = (event: string) => event === "gg.nominations";

  it("charges a contender who missed an announced field", () => {
    const find = (s: typeof defaults) =>
      predict("oscars", "sactr", results.all, s).find(
        (p) => p.person === "Sophie Okonedo",
      );
    const before = find(noSnubs);
    const after = find(defaults);
    expect(snubs(after)?.filter(scoped)).toEqual(["gg.nominations"]);
    const cost = (snubs(after) ?? []).reduce(
      (sum, id) =>
        sum +
        (defaults.weights[id as keyof typeof defaults.weights] ?? 0) *
          DEFAULT_SNUB_VALUE,
      0,
    );
    expect(after?.score).toBeCloseTo((before?.score ?? 0) - cost, 9);
  });

  it("never snubs a nominee", () => {
    const cruz = predict("oscars", "sactr").find(
      (p) => p.person === "Penélope Cruz",
    );
    expect(snubs(cruz)?.filter(scoped)).toEqual([]);
  });

  it("spares documentaries the Globes wouldn't consider", () => {
    for (const cat of ["pic", "dir", "sactr"]) {
      const ycse = predict("oscars", cat).find((p) => p.film === "ycse");
      expect(ycse).toBeDefined();
      expect(snubs(ycse)?.filter(scoped)).toEqual([]);
    }
  });

  it("ignores upcoming fields, even with a simulated nominee", () => {
    const upcoming = catalog.events.find(
      (e) =>
        e.snubs && e.status === "upcoming" && e.cats.some((c) => c === "pic"),
    );
    if (!upcoming) return; // every snub field is in: nothing left to simulate
    const simulated = [
      ...results.all,
      { event: upcoming.id, cat: "pic", type: "nom", film: "odyssey" },
    ] as unknown as readonly Result[];
    for (const p of predict("oscars", "pic", simulated))
      expect(snubs(p)).not.toContain(upcoming.id);
  });

  it("excludes the target's own field", () => {
    for (const p of predict("cca", "sactr"))
      expect(snubs(p)).not.toContain("cca.nominations");
  });
});
