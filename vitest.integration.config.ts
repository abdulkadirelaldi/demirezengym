import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Yalnızca entegrasyon testleri (test DB `demirezen_test`). Eşdeğeri: `vitest run --project integration`.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    name: "integration",
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["./tests/setup/vitest-env.ts", "./tests/setup/next-mocks.ts"],
    globalSetup: ["./tests/setup/vitest-global-setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
