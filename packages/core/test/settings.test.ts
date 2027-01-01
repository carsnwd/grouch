import { describe, expect, it, vi } from "vitest";
import {
  createServices,
  type EventId,
  type KeyValueStore,
  LEGACY_EVENT_IDS,
  legacyBodyId,
  type Result,
  ScenarioService,
  type Settings,
  toEventId,
} from "../src";
import { seasonData } from "./season-fixture";

const CLOCK = { today: () => "2026-12-19" };
const CURRENT_KEY = "grouch-v1";
const LEGACY_KEY = "awards-tracker-v1";

const PGA_NOMS = toEventId(legacyBodyId("pga"), "nominations");
const PGA_WINS = toEventId(legacyBodyId("pga"), "winners");
const OSCAR_WINS = toEventId(legacyBodyId("oscar"), "winners");

const legacyKeyFor = (event: EventId): string => {
  const entry = Object.entries(LEGACY_EVENT_IDS).find(([, v]) => v === event);
  if (!entry) throw new Error(`no legacy alias for ${event}`);
  return entry[0];
};

function fakeStore(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const store: KeyValueStore = {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => {
      values.set(key, value);
    },
  };
  return { values, store };
}

const compose = (store: KeyValueStore) =>
  createServices({ data: seasonData, clock: CLOCK, store });

const envelope = (values: Map<string, string>) =>
  JSON.parse(values.get(CURRENT_KEY) ?? "null") as {
    version?: number;
    nomValue?: number;
    crossBlend?: boolean;
    weights?: Record<string, number>;
    scenario?: unknown;
  } | null;

describe("SettingsService defaults", () => {
  it("starts from catalog defaults on an empty store without writing", () => {
    const { values, store } = fakeStore();
    const { scenario, settings } = compose(store);
    const s = settings.getSnapshot();
    expect(s.weights[PGA_NOMS]).toBe(7);
    expect(s.weights[PGA_WINS]).toBe(10);
    expect(s.nomValue).toBe(0.35);
    expect(s.crossBlend).toBe(true);
    expect(scenario.getSnapshot()).toEqual([]);
    expect(values.has(CURRENT_KEY)).toBe(false);
  });

  it("keeps the snapshot identity until state actually changes", () => {
    const { settings } = compose(fakeStore().store);
    const s0 = settings.getSnapshot();
    expect(settings.getSnapshot()).toBe(s0);
    settings.setNomValue(0.35);
    settings.setWeight(PGA_NOMS, 7);
    settings.setCrossBlend(true);
    settings.resetWeights();
    expect(settings.getSnapshot()).toBe(s0);
  });
});

describe("SettingsService actions", () => {
  it("replaces the snapshot immutably and notifies subscribers", () => {
    const { settings } = compose(fakeStore().store);
    const s0 = settings.getSnapshot();
    let notified = 0;
    let seen: Settings | undefined;
    const unsubscribe = settings.subscribe(() => {
      notified++;
      seen = settings.getSnapshot();
    });
    settings.setWeight(PGA_NOMS, 2.5);
    const s1 = settings.getSnapshot();
    expect(s1).not.toBe(s0);
    expect(s1.weights).not.toBe(s0.weights);
    expect(s1.weights[PGA_NOMS]).toBe(2.5);
    expect(s0.weights[PGA_NOMS]).toBe(7);
    expect(notified).toBe(1);
    expect(seen).toBe(s1);

    unsubscribe();
    settings.setNomValue(0.5);
    expect(notified).toBe(1);
    const s2 = settings.getSnapshot();
    expect(s2.nomValue).toBe(0.5);
    // Method changes reuse the weights object.
    expect(s2.weights).toBe(s1.weights);
  });

  it("rejects invalid edits without notifying", () => {
    const { settings } = compose(fakeStore().store);
    const s0 = settings.getSnapshot();
    let notified = 0;
    settings.subscribe(() => {
      notified++;
    });
    settings.setWeight("bogus.event" as EventId, 3);
    settings.setWeight(PGA_NOMS, -1);
    settings.setWeight(PGA_NOMS, Number.NaN);
    settings.setNomValue(-0.5);
    settings.setNomValue(1.5);
    settings.setNomValue(Number.NaN);
    expect(settings.getSnapshot()).toBe(s0);
    expect(notified).toBe(0);
  });

  it("resets only the weights while preserving the other settings", () => {
    const { settings } = compose(fakeStore().store);
    settings.setNomValue(0.7);
    settings.setCrossBlend(false);
    settings.setWeight(PGA_WINS, 3);
    settings.resetWeights();
    const s = settings.getSnapshot();
    expect(s.weights[PGA_WINS]).toBe(10);
    expect(s.weights[PGA_NOMS]).toBe(7);
    expect(s.nomValue).toBe(0.7);
    expect(s.crossBlend).toBe(false);
  });
});

describe("ScenarioService", () => {
  it("merges optimistic rows into a memoized effective result set", () => {
    const { results, scenario, settings } = compose(fakeStore().store);
    // An empty scenario shares the base array by reference.
    expect(scenario.effectiveResults()).toBe(results.all);

    let notified = 0;
    let seenSnapshot: readonly Result[] | undefined;
    let seenEffective: readonly Result[] | undefined;
    const unsubscribe = scenario.subscribe(() => {
      notified++;
      seenSnapshot = scenario.getSnapshot();
      seenEffective = scenario.effectiveResults();
    });

    const row = results.parse({
      event: OSCAR_WINS,
      cat: "pic",
      type: "win",
      film: "odyssey",
    });
    scenario.add(row);
    const snapshot = scenario.getSnapshot();
    const effective = scenario.effectiveResults();
    expect(snapshot).toEqual([row]);
    expect(effective).toEqual([...results.all, row]);
    expect(notified).toBe(1);
    expect(seenSnapshot).toBe(snapshot);
    expect(seenEffective).toBe(effective);

    // The effective array is stable between reads and settings edits.
    expect(scenario.effectiveResults()).toBe(effective);
    settings.setNomValue(0.5);
    expect(scenario.effectiveResults()).toBe(effective);

    scenario.remove(0);
    expect(notified).toBe(2);
    const empty = scenario.getSnapshot();
    const removed = scenario.effectiveResults();
    expect(removed).not.toBe(effective);
    expect(removed).toBe(results.all);

    // Invalid removes and clearing an empty scenario are silent no-ops.
    scenario.remove(-1);
    scenario.remove(0.5);
    scenario.remove(Number.NaN);
    scenario.clear();
    expect(notified).toBe(2);
    expect(scenario.getSnapshot()).toBe(empty);

    unsubscribe();
    scenario.add(row);
    expect(notified).toBe(2);
    expect(scenario.getSnapshot()).toEqual([row]);
  });

  it("keeps distinct nominees but replaces a repeated contender or winner", () => {
    const { results, scenario } = compose(fakeStore().store);
    const nomA = results.parse({
      event: PGA_NOMS,
      cat: "pic",
      type: "nom",
      film: "odyssey",
    });
    const nomB = results.parse({
      event: PGA_NOMS,
      cat: "pic",
      type: "nom",
      film: "ycse",
    });
    scenario.add(nomA);
    scenario.add(nomB);
    // Multiple nominee contenders in the same event/category remain.
    expect(scenario.getSnapshot()).toEqual([nomA, nomB]);

    // Re-adding the same contender replaces that row.
    const withNoms = scenario.getSnapshot();
    const nomA2 = results.parse({
      event: PGA_NOMS,
      cat: "pic",
      type: "nom",
      film: "odyssey",
    });
    scenario.add(nomA2);
    expect(scenario.getSnapshot()).toEqual([nomB, nomA2]);
    expect(withNoms).toEqual([nomA, nomB]);

    // Another winner of the same event/category replaces the winner only.
    const winA = results.parse({
      event: OSCAR_WINS,
      cat: "pic",
      type: "win",
      film: "odyssey",
    });
    const winB = results.parse({
      event: OSCAR_WINS,
      cat: "pic",
      type: "win",
      film: "ycse",
    });
    scenario.add(winA);
    const withWin = scenario.getSnapshot();
    scenario.add(winB);
    expect(scenario.getSnapshot()).toEqual([nomB, nomA2, winB]);
    // The prior snapshot is unchanged.
    expect(withWin).toEqual([nomB, nomA2, winA]);
  });

  it("removes only rows matching the event, category, type and contender", () => {
    const { results } = compose(fakeStore().store);
    const row = results.parse({
      event: OSCAR_WINS,
      cat: "dir",
      type: "win",
      film: "odyssey",
      person: "Christopher Nolan",
    });
    const others: Result[] = [
      { ...row, event: PGA_WINS },
      { ...row, cat: results.parse({ ...row, cat: "pic" }).cat },
      { ...row, type: "nom" },
      { ...row, film: results.parse({ ...row, film: "ycse" }).film },
      { ...row, person: "Other contender" },
    ];
    const save = vi.fn();
    const listener = vi.fn();
    const scenario = new ScenarioService(results, [row, ...others], save);
    scenario.subscribe(listener);
    scenario.removeByMatch({ ...row, note: "ignored" });
    const snapshot = scenario.getSnapshot();
    expect(snapshot).toEqual(others);
    scenario.removeByMatch(row);
    expect(scenario.getSnapshot()).toBe(snapshot);
    expect(save).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("reports rows matching the event, category, type and contender, ignoring notes", () => {
    const { results } = compose(fakeStore().store);
    const row = results.parse({
      event: OSCAR_WINS,
      cat: "dir",
      type: "win",
      film: "odyssey",
      person: "Christopher Nolan",
      note: "stored note",
    });
    const decoy = results.parse({
      event: PGA_NOMS,
      cat: "pic",
      type: "nom",
      film: "ycse",
    });
    const scenario = new ScenarioService(results, [row, decoy], vi.fn());

    expect(scenario.has(row)).toBe(true);
    // A different or absent note does not affect the match.
    expect(scenario.has({ ...row, note: "changed" })).toBe(true);
    expect(
      scenario.has(
        results.parse({
          event: OSCAR_WINS,
          cat: "dir",
          type: "win",
          film: "odyssey",
          person: "Christopher Nolan",
        }),
      ),
    ).toBe(true);

    // Any difference in event, category, type or contender breaks the match.
    const miss: Result[] = [
      { ...row, event: PGA_WINS },
      { ...row, cat: results.parse({ ...row, cat: "pic" }).cat },
      { ...row, type: "nom" },
      { ...row, film: results.parse({ ...row, film: "ycse" }).film },
      { ...row, person: "Other contender" },
    ];
    for (const x of miss) expect(scenario.has(x)).toBe(false);

    const empty = new ScenarioService(results, [], vi.fn());
    expect(empty.has(row)).toBe(false);
  });
});

describe("SettingsService persistence", () => {
  it("persists edits and restores them on reconstruction", () => {
    const { store } = fakeStore();
    compose(store).settings.setWeight(PGA_NOMS, 4.25);
    compose(store).settings.setNomValue(0.5);
    const { settings } = compose(store);
    const s = settings.getSnapshot();
    expect(s.weights[PGA_NOMS]).toBe(4.25);
    expect(s.nomValue).toBe(0.5);
  });

  it("writes a versioned envelope under the current key", () => {
    const { values, store } = fakeStore();
    compose(store).settings.setNomValue(0.5);
    const env = envelope(values);
    expect(env?.version).toBe(1);
    expect(env?.nomValue).toBe(0.5);
    expect(env?.weights?.[PGA_NOMS]).toBe(7);
    expect(env?.scenario).toEqual([]);
    expect(values.has(LEGACY_KEY)).toBe(false);
  });

  it("persists scenario rows and edits without clobbering settings", () => {
    const { values, store } = fakeStore();
    const services = compose(store);
    services.settings.setNomValue(0.5);
    const row = services.results.parse({
      event: OSCAR_WINS,
      cat: "pic",
      type: "win",
      film: "odyssey",
    });
    const row2 = services.results.parse({
      event: OSCAR_WINS,
      cat: "doc",
      type: "win",
      film: "ycse",
    });
    services.scenario.add(row);
    services.scenario.add(row2);

    const again = compose(store);
    expect(again.scenario.getSnapshot()).toEqual([row, row2]);
    expect(again.settings.getSnapshot().nomValue).toBe(0.5);

    // A settings edit must keep the stored scenario, and vice versa.
    again.settings.setCrossBlend(false);
    expect(envelope(values)?.scenario).toEqual([
      { event: OSCAR_WINS, cat: "pic", type: "win", film: "odyssey" },
      { event: OSCAR_WINS, cat: "doc", type: "win", film: "ycse" },
    ]);

    // Removing a row persists too.
    again.scenario.remove(0);
    expect(envelope(values)?.scenario).toEqual([
      { event: OSCAR_WINS, cat: "doc", type: "win", film: "ycse" },
    ]);
    expect(compose(store).scenario.getSnapshot()).toEqual([row2]);

    again.scenario.clear();
    expect(envelope(values)?.scenario).toEqual([]);
    const third = compose(store);
    expect(third.scenario.getSnapshot()).toEqual([]);
    expect(third.settings.getSnapshot().crossBlend).toBe(false);
    expect(third.settings.getSnapshot().nomValue).toBe(0.5);
  });
});

describe("legacy migration", () => {
  it("maps legacy weight keys onto canonical events and writes the new key", () => {
    const legacy = JSON.stringify({
      weights: { [legacyKeyFor(PGA_NOMS)]: 2.5, [legacyKeyFor(PGA_WINS)]: 7 },
    });
    const { values, store } = fakeStore({ [LEGACY_KEY]: legacy });
    const { settings } = compose(store);
    const s = settings.getSnapshot();
    expect(s.weights[PGA_NOMS]).toBe(2.5);
    expect(s.weights[PGA_WINS]).toBe(7);

    const env = envelope(values);
    expect(env?.version).toBe(1);
    expect(env?.weights?.[PGA_NOMS]).toBe(2.5);
    expect(env?.weights?.[legacyKeyFor(PGA_NOMS)]).toBeUndefined();
    // The old key is left in place, byte for byte.
    expect(values.get(LEGACY_KEY)).toBe(legacy);
  });

  it("keeps canonical entries over legacy aliases regardless of order", () => {
    for (const weights of [
      { [PGA_NOMS]: 3, [legacyKeyFor(PGA_NOMS)]: 8 },
      { [legacyKeyFor(PGA_NOMS)]: 8, [PGA_NOMS]: 3 },
      { [legacyKeyFor(PGA_NOMS)]: 8, [PGA_NOMS]: 0 },
    ]) {
      const { store } = fakeStore({
        [LEGACY_KEY]: JSON.stringify({ weights }),
      });
      const { settings } = compose(store);
      expect(settings.getSnapshot().weights[PGA_NOMS]).toBe(weights[PGA_NOMS]);
    }
  });

  it("drops unknown, malformed and prototype-colliding weight entries", () => {
    const { store } = fakeStore({
      [LEGACY_KEY]: JSON.stringify({
        weights: {
          [PGA_NOMS]: 4,
          bogus: 5,
          "bogus.winners": 5,
          constructor: 4,
          toString: 6,
          [PGA_WINS]: -1,
          nomValue: "high",
        },
        nomValue: 0.9,
        crossBlend: false,
      }),
    });
    const s = compose(store).settings.getSnapshot();
    expect(s.weights[PGA_NOMS]).toBe(4);
    // Negative and non-numeric entries fall back to catalog defaults.
    expect(s.weights[PGA_WINS]).toBe(10);
    for (const key of ["bogus", "bogus.winners", "constructor", "toString"]) {
      expect(Object.keys(s.weights)).not.toContain(key);
    }
    expect(s.nomValue).toBe(0.9);
    expect(s.crossBlend).toBe(false);
  });

  it("migrates a legacy Oscar winner lock that stays locked on reload", () => {
    const legacy = JSON.stringify({
      scenario: [
        {
          body: legacyKeyFor(OSCAR_WINS),
          cat: "pic",
          type: "win",
          film: "odyssey",
        },
      ],
    });
    const { values, store } = fakeStore({ [LEGACY_KEY]: legacy });
    const services = compose(store);
    expect(services.scenario.getSnapshot()).toEqual([
      { event: OSCAR_WINS, cat: "pic", type: "win", film: "odyssey" },
    ]);
    // The migration envelope already carries the canonical row.
    expect(envelope(values)?.scenario).toEqual([
      { event: OSCAR_WINS, cat: "pic", type: "win", film: "odyssey" },
    ]);

    const reloaded = compose(store);
    const tcat = reloaded.prediction
      .getTarget("oscars")
      .cats.find((c) => c.id === "pic");
    if (!tcat) throw new Error("Oscar Picture category missing");
    const row = reloaded.prediction
      .predict(
        "oscars",
        tcat,
        reloaded.scenario.effectiveResults(),
        reloaded.settings.getSnapshot(),
      )
      .find((r) => r.key === "odyssey|");
    expect(row).toMatchObject({ locked: "win", nomP: 1, winP: 1 });
    expect(values.get(LEGACY_KEY)).toBe(legacy);
  });

  it("accepts canonical rows and drops unmappable ones under the legacy key", () => {
    const { store } = fakeStore({
      [LEGACY_KEY]: JSON.stringify({
        scenario: [
          {
            event: OSCAR_WINS,
            cat: "pic",
            type: "win",
            film: "odyssey",
          },
          { body: "bogus", cat: "pic", type: "win", film: "ycse" },
          { event: "bogus.winners", cat: "pic", type: "win", film: "ycse" },
          { cat: "pic", type: "win", film: "ycse" },
          "junk",
        ],
      }),
    });
    expect(compose(store).scenario.getSnapshot()).toEqual([
      { event: OSCAR_WINS, cat: "pic", type: "win", film: "odyssey" },
    ]);
  });

  it("prefers the current key and never falls back to legacy once it exists", () => {
    const { values, store } = fakeStore({
      [CURRENT_KEY]: JSON.stringify({ version: 1, nomValue: 0.6 }),
      [LEGACY_KEY]: JSON.stringify({ nomValue: 0.9 }),
    });
    expect(compose(store).settings.getSnapshot().nomValue).toBe(0.6);
    // Mutating the legacy key afterwards changes nothing.
    values.set(LEGACY_KEY, JSON.stringify({ nomValue: 0.1 }));
    expect(compose(store).settings.getSnapshot().nomValue).toBe(0.6);
  });

  it("marks migration even when the legacy payload is corrupt", () => {
    const { values, store } = fakeStore({ [LEGACY_KEY]: "not json" });
    const { settings } = compose(store);
    expect(settings.getSnapshot().nomValue).toBe(0.35);
    const env = envelope(values);
    expect(env?.version).toBe(1);
    expect(env?.nomValue).toBe(0.35);
    expect(values.get(LEGACY_KEY)).toBe("not json");
  });
});

describe("stored payload handling", () => {
  it("falls back to defaults for corrupt or unversioned current data", () => {
    for (const raw of [
      "not json",
      "null",
      "42",
      '"x"',
      "[1,2]",
      "{}",
      JSON.stringify({ version: "1" }),
      JSON.stringify({ nomValue: 0.9 }),
    ]) {
      const { store } = fakeStore({
        [CURRENT_KEY]: raw,
        [LEGACY_KEY]: JSON.stringify({ nomValue: 0.9 }),
      });
      const s = compose(store).settings.getSnapshot();
      // Malformed current data does not revisit the legacy key.
      expect(s.nomValue).toBe(0.35);
      expect(s.weights[PGA_NOMS]).toBe(7);
    }
  });

  it("keeps defaults for invalid stored fields", () => {
    const { store } = fakeStore({
      [CURRENT_KEY]: JSON.stringify({
        version: 1,
        weights: { [PGA_NOMS]: -3, bogus: 4, [PGA_WINS]: "high" },
        nomValue: 1.5,
        crossBlend: "yes",
        scenario: "nope",
      }),
    });
    const services = compose(store);
    const s = services.settings.getSnapshot();
    expect(s.weights[PGA_NOMS]).toBe(7);
    expect(s.weights[PGA_WINS]).toBe(10);
    expect(s.nomValue).toBe(0.35);
    expect(s.crossBlend).toBe(true);
    expect(services.scenario.getSnapshot()).toEqual([]);
  });

  it("accepts nomination values within [0,1] only", () => {
    for (const [raw, expected] of [
      [0, 0],
      [1, 1],
      [0.9, 0.9],
      [1.5, 0.35],
      [-0.5, 0.35],
      ["x", 0.35],
    ] as const) {
      const { store } = fakeStore({
        [CURRENT_KEY]: JSON.stringify({ version: 1, nomValue: raw }),
      });
      expect(compose(store).settings.getSnapshot().nomValue).toBe(expected);
    }
  });

  it("refuses legacy aliases under the current key", () => {
    const { store } = fakeStore({
      [CURRENT_KEY]: JSON.stringify({
        version: 1,
        weights: { [legacyKeyFor(PGA_NOMS)]: 9 },
        scenario: [
          {
            body: legacyKeyFor(OSCAR_WINS),
            cat: "pic",
            type: "win",
            film: "odyssey",
          },
        ],
      }),
    });
    const { scenario, settings } = compose(store);
    expect(settings.getSnapshot().weights[PGA_NOMS]).toBe(7);
    expect(scenario.getSnapshot()).toEqual([]);
  });

  it("never overwrites a newer stored version", () => {
    const newer = JSON.stringify({ version: 2, nomValue: 0.9 });
    const { values, store } = fakeStore({
      [CURRENT_KEY]: newer,
      [LEGACY_KEY]: JSON.stringify({ nomValue: 0.1 }),
    });
    const { results, scenario, settings } = compose(store);
    // Defaults in memory; neither the newer version nor the legacy key apply.
    expect(settings.getSnapshot().nomValue).toBe(0.35);
    settings.setNomValue(0.5);
    settings.setWeight(PGA_NOMS, 1);
    scenario.add(
      results.parse({
        event: OSCAR_WINS,
        cat: "pic",
        type: "win",
        film: "odyssey",
      }),
    );
    expect(settings.getSnapshot().nomValue).toBe(0.5);
    expect(values.get(CURRENT_KEY)).toBe(newer);
  });
});

describe("unavailable storage", () => {
  const throwing: KeyValueStore = {
    get: () => {
      throw new Error("denied");
    },
    set: () => {
      throw new Error("denied");
    },
  };

  it("serves defaults and keeps edits observable in memory", () => {
    const { results, scenario, settings } = compose(throwing);
    expect(settings.getSnapshot().nomValue).toBe(0.35);
    expect(scenario.getSnapshot()).toEqual([]);
    settings.setNomValue(0.5);
    scenario.add(
      results.parse({
        event: OSCAR_WINS,
        cat: "pic",
        type: "win",
        film: "odyssey",
      }),
    );
    expect(settings.getSnapshot().nomValue).toBe(0.5);
    expect(scenario.getSnapshot()).toHaveLength(1);
  });

  it("persists the snub value and drops invalid ones", () => {
    const load = (snubValue: unknown) =>
      compose(
        fakeStore({
          [CURRENT_KEY]: JSON.stringify({ version: 1, snubValue }),
        }).store,
      ).settings.getSnapshot().snubValue;
    expect(load(0)).toBe(0);
    expect(load(0.3)).toBe(0.3);
    expect(load(1.5)).toBe(0.15);
    expect(load("high")).toBe(0.15);
  });
});
