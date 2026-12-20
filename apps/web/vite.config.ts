import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { seasonDataPlugin } from "./season-data-plugin.ts";

export default defineConfig({
  plugins: [seasonDataPlugin(), react()],
  build: { chunkSizeWarningLimit: 5000 },
});
