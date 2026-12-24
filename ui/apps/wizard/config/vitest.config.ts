import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const setupFile = fileURLToPath(
  new URL("../src/test/setup.ts", import.meta.url),
);

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    pool: "vmThreads",
    setupFiles: [setupFile],
    globals: true,
    exclude: ["node_modules/**"],
  },
});
