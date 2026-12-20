import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { seasonDataPlugin } from "./season-data-plugin.ts";

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/grouch/").
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [seasonDataPlugin(), react()],
  build: { chunkSizeWarningLimit: 5000 },
});
