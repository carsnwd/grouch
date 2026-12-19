import { describe, expect, it } from "vitest";
import {
  type FilmTotal,
  type Prediction,
  TARGETS,
  type TargetId,
} from "../src/engine";
import filmTotalsDefaultsJson from "./golden/film-totals-defaults.json";
import filmTotalsNomValueJson from "./golden/film-totals-nom-value-0.5.json";
import predictCrossBlendOffJson from "./golden/predict-cross-blend-off.json";
import predictDefaultsJson from "./golden/predict-defaults.json";
import predictNomValueJson from "./golden/predict-nom-value-0.5.json";
import predictScenarioJson from "./golden/predict-scenario.json";
import {
  captureFilmTotals,
  capturePredictions,
  filmTotalVariants,
  predictVariants,
} from "./golden-harness";

type PredictGolden = Record<TargetId, Record<string, Prediction[]>>;

const PREDICT_GOLDENS = {
  "predict-defaults": predictDefaultsJson,
  "predict-nom-value-0.5": predictNomValueJson,
  "predict-cross-blend-off": predictCrossBlendOffJson,
  "predict-scenario": predictScenarioJson,
} as unknown as Record<string, PredictGolden>;

const FILM_TOTAL_GOLDENS = {
  "film-totals-defaults": filmTotalsDefaultsJson,
  "film-totals-nom-value-0.5": filmTotalsNomValueJson,
} as unknown as Record<string, FilmTotal[]>;

describe("predict() golden snapshots", () => {
  for (const v of predictVariants()) {
    describe(v.name, () => {
      const actual = capturePredictions(v.results, v.settings);
      const golden = PREDICT_GOLDENS[v.name];
      for (const target of TARGETS) {
        for (const tc of target.cats) {
          it(`${target.id}.${tc.id} matches golden`, () => {
            expect(actual[target.id][tc.id]).toEqual(golden[target.id][tc.id]);
          });
        }
      }
    });
  }
});

describe("filmTotals() golden snapshots", () => {
  for (const v of filmTotalVariants()) {
    it(`${v.name} matches golden`, () => {
      expect(captureFilmTotals(v.results, v.settings)).toEqual(
        FILM_TOTAL_GOLDENS[v.name],
      );
    });
  }
});

describe("predict-scenario exercises locks", () => {
  const scenario = predictVariants().find((v) => v.name === "predict-scenario");
  if (!scenario) throw new Error("predict-scenario variant missing");
  const preds = capturePredictions(scenario.results, scenario.settings);
  const find = (cat: Prediction[], key: string) => {
    const p = cat.find((c) => c.key === key);
    if (!p) throw new Error(`contender ${key} missing`);
    return p;
  };

  it("applies nomination locks", () => {
    const pic = find(preds.oscars.pic, "odyssey|");
    expect(pic.locked).toBe("nom");
    expect(pic.nomP).toBe(1);
    const act = find(preds.oscars.act, "odyssey|Matt Damon");
    expect(act.locked).toBe("nom");
    expect(act.nomP).toBe(1);
  });

  it("applies a winner lock", () => {
    const dir = preds.oscars.dir;
    const winner = find(dir, "bola|Javier Calvo & Javier Ambrossi");
    expect(winner.locked).toBe("win");
    expect(winner.nomP).toBe(1);
    expect(winner.winP).toBe(1);
    for (const c of dir) {
      if (c.key !== winner.key) expect(c.winP).toBe(0);
    }
  });

  it("zeroes unlocked contenders in a fully locked category", () => {
    const anim = preds.oscars.anim;
    const locked = anim.filter((c) => c.locked === "nom");
    expect(locked).toHaveLength(5);
    for (const c of locked) expect(c.nomP).toBe(1);
    const unlocked = anim.filter((c) => c.locked === undefined);
    expect(unlocked.length).toBeGreaterThanOrEqual(1);
    for (const c of unlocked) expect(c.nomP).toBe(0);
  });

  it("applies a winner lock in a fixed-field Globes category", () => {
    const picD = preds.gg.pic_d;
    for (const c of picD) {
      expect(c.fixed).toBe(true);
      expect(c.nomP).toBe(1);
    }
    const winner = find(picD, "odyssey|");
    expect(winner.locked).toBe("win");
    expect(winner.winP).toBe(1);
  });
});
