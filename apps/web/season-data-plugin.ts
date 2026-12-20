import { fileURLToPath } from "node:url";
import { readSeasonFiles } from "@grouch/core/read-season-files";
import {
  isResultFile,
  parseSeasonData,
  seasonFiles,
} from "@grouch/core/season-data";
import { normalizePath, type Plugin } from "vite";

// https://vite.dev/guide/api-plugin.html#virtual-modules-convention
// https://vite.dev/changes/hotupdate-hook
const directory = new URL("../../data/", import.meta.url);
const virtualId = "virtual:season-data";
const resolvedId = `\0${virtualId}`;
const dataPath = normalizePath(fileURLToPath(directory));
const resultsPath = normalizePath(
  fileURLToPath(new URL("results/", directory)),
);
const files = seasonFiles.map((name) =>
  normalizePath(fileURLToPath(new URL(name, directory))),
);

export function seasonDataPlugin(): Plugin {
  return {
    name: "grouch-season-data",
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      const loaded = readSeasonFiles(directory);
      for (const name of Object.keys(loaded)) {
        this.addWatchFile(
          normalizePath(fileURLToPath(new URL(name, directory))),
        );
      }
      const json = JSON.stringify(
        parseSeasonData(loaded, (message) => this.warn(message)),
      );
      return `export default JSON.parse(${JSON.stringify(json)});`;
    },
    configureServer(server) {
      server.watcher.add([...files, resultsPath]);
    },
    async hotUpdate({ file, timestamp, type, read }) {
      const path = normalizePath(file);
      const relative = path.startsWith(dataPath)
        ? path.slice(dataPath.length)
        : "";
      if (!files.includes(path) && !isResultFile(relative)) return;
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
