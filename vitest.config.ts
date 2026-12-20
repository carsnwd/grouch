import { configDefaults, defineConfig } from "vitest/config";
import { seasonDataPlugin } from "./apps/web/season-data-plugin.ts";

export default defineConfig({
  plugins: [seasonDataPlugin()],
  test: {
    exclude: [...configDefaults.exclude, "**/.worktrees/**"],
  },
});
