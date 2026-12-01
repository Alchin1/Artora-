import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const src = (p: string) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": src(""),
      // The marker package throws outside a React Server environment.
      "server-only": src("test/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    // Several test files start their own embedded Postgres in parallel.
    testTimeout: 20_000,
    include: ["src/**/*.test.ts"],
  },
});
