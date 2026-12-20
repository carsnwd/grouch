import { defineConfig } from "vitest/config";
import { seasonDataPlugin } from "./apps/web/season-data-plugin.ts";

export default defineConfig({ plugins: [seasonDataPlugin()] });
