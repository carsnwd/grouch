// Regenerates the golden snapshots in apps/web/test/golden/.
// Run from the repo root: node apps/web/scripts/capture-golden.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import type {
  captureFilmTotals,
  capturePredictions,
  filmTotalVariants,
  predictVariants,
} from "../test/golden-harness";

interface Harness {
  capturePredictions: typeof capturePredictions;
  captureFilmTotals: typeof captureFilmTotals;
  predictVariants: typeof predictVariants;
  filmTotalVariants: typeof filmTotalVariants;
}

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(webRoot, "test", "golden");

const server = await createServer({
  root: webRoot,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});

try {
  const harness = (await server.ssrLoadModule(
    "/test/golden-harness.ts",
  )) as Harness;
  mkdirSync(outDir, { recursive: true });
  for (const v of harness.predictVariants()) {
    const data = harness.capturePredictions(v.results, v.settings);
    writeFileSync(
      join(outDir, `${v.name}.json`),
      `${JSON.stringify(data, null, 2)}\n`,
    );
    console.log(`wrote ${v.name}.json`);
  }
  for (const v of harness.filmTotalVariants()) {
    const data = harness.captureFilmTotals(v.results, v.settings);
    writeFileSync(
      join(outDir, `${v.name}.json`),
      `${JSON.stringify(data, null, 2)}\n`,
    );
    console.log(`wrote ${v.name}.json`);
  }
} finally {
  await server.close();
}
