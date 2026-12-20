import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  parseSeasonData,
  seasonFiles,
  type SeasonFiles,
} from "@grouch/core/season-data";
import { normalizePath, type Plugin } from "vite";

// https://vite.dev/guide/api-plugin.html#virtual-modules-convention
// https://vite.dev/changes/hotupdate-hook
const directory = new URL("../../data/", import.meta.url);
const virtualId = "virtual:season-data";
const resolvedId = `\0${virtualId}`;
const files = seasonFiles.map((name) =>
  normalizePath(fileURLToPath(new URL(name, directory))),
);

function loadSeasonFiles(): SeasonFiles {
  const loaded: SeasonFiles = {};
  for (const name of seasonFiles) {
    try {
      loaded[name] = readFileSync(new URL(name, directory), "utf8");
    } catch (error) {
      loaded[name] = error instanceof Error ? error : new Error(String(error));
    }
  }
  return loaded;
}

export function seasonDataPlugin(): Plugin {
  return {
    name: "grouch-season-data",
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      for (const file of files) this.addWatchFile(file);
      const json = JSON.stringify(parseSeasonData(loadSeasonFiles()));
      return `export default JSON.parse(${JSON.stringify(json)});`;
    },
    configureServer(server) {
      server.watcher.add(files);
    },
    async hotUpdate({ file, timestamp, type, read }) {
      if (!files.includes(normalizePath(file))) return;
      if (type === "update") await read();
      const { moduleGraph, hot } = this.environment;
      const module = moduleGraph.getModuleById(resolvedId);
      if (module)
        moduleGraph.invalidateModule(module, new Set(), timestamp, true);
      if (this.environment.name === "client") hot.send({ type: "full-reload" });
      return [];
    },
  };
}
