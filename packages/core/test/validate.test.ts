/// <reference types="node" />
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const script = fileURLToPath(
  new URL("../scripts/validate.ts", import.meta.url),
);
const dataDir = fileURLToPath(new URL("../../../data", import.meta.url));

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length > 0) {
    rmSync(dirs.pop() as string, { recursive: true, force: true });
  }
});

/** A throwaway copy of the real data directory, optionally mutated. */
const fixture = (mutate?: (dir: string) => void): string => {
  const dir = mkdtempSync(join(tmpdir(), "grouch-validate-"));
  dirs.push(dir);
  cpSync(dataDir, dir, { recursive: true });
  mutate?.(dir);
  return dir;
};

const run = (dir: string) =>
  spawnSync(process.execPath, ["--experimental-strip-types", script, dir], {
    encoding: "utf8",
  });

/** Writes a self-contained results file for sag, a body with no real
 *  results file yet, so fixtures don't depend on existing data. */
const setResults = (dir: string, text: string) =>
  writeFileSync(join(dir, "results", "sag.yaml"), text);

describe("validate script", () => {
  it("validates a pristine copy of the data directory", () => {
    const result = run(fixture());
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Season data is valid.");
  });

  it("fails on a duplicate result identity even with a different note", () => {
    const result = run(
      fixture((dir) =>
        setResults(
          dir,
          "winners:\n  act:\n    - { type: win, film: odyssey, person: X }\n    - { type: win, film: odyssey, person: X, note: Different note }\n",
        ),
      ),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "results/sag.yaml: winners.act[1]: Duplicate result",
    );
  });

  it("fails on an unknown result category", () => {
    const result = run(
      fixture((dir) =>
        setResults(
          dir,
          "winners:\n  fake_cat:\n    - { type: win, film: ycse }\n",
        ),
      ),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'results/sag.yaml: winners.fake_cat: Unknown category "fake_cat"',
    );
  });

  it("warns without failing on a probable person misspelling", () => {
    const result = run(
      fixture((dir) =>
        setResults(
          dir,
          "winners:\n  actr:\n    - { type: win, film: obsession, person: Inde Navarete }\n",
        ),
      ),
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Season data is valid.");
    expect(result.stderr).toContain("Inde Navarrette");
    expect(result.stderr).toContain("Inde Navarete");
    expect(result.stderr).toContain(
      'Possible misspelling for film "obsession"',
    );
  });
});
