import { readdirSync, readFileSync } from "node:fs";
import {
  isResultFile,
  seasonFiles,
  type SeasonFile,
  type SeasonFiles,
} from "../src/data/season-data.ts";

/** Reads every season YAML file under `directory`: the fixed files plus all
 *  direct regular results/*.yaml files. Missing results directory or file
 *  read errors fail closed (thrown or captured as Error entries). */
export function readSeasonFiles(directory: URL): SeasonFiles {
  const files: SeasonFiles = {};
  const read = (name: SeasonFile) => {
    try {
      files[name] = readFileSync(new URL(name, directory), "utf8");
    } catch (error) {
      files[name] = error instanceof Error ? error : new Error(String(error));
    }
  };
  for (const name of seasonFiles) read(name);
  for (const entry of readdirSync(new URL("results/", directory), {
    withFileTypes: true,
  })) {
    const name = `results/${entry.name}`;
    if (entry.isFile() && isResultFile(name)) read(name);
  }
  return files;
}
